import "server-only";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { connection } from "next/server";
import * as schema from "./schema";
import { migrations } from "./migrations";

export type DB = PostgresJsDatabase<typeof schema>;

type Executor = (sql: string) => Promise<unknown>;

type DbState = { db: DB; exec: Executor };

const globalForDb = globalThis as unknown as { __wgDb?: Promise<DbState> };

async function connect(): Promise<DbState> {
  const url = process.env.DATABASE_URL;

  if (url) {
    // Production: Supabase / any Postgres. `prepare: false` keeps it compatible
    // with Supabase's transaction pooler (port 6543).
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const client = postgres(url, { prepare: false, max: 5 });
    return {
      db: drizzle(client, { schema }),
      exec: (sql) => client.unsafe(sql),
    };
  }

  if (process.env.NODE_ENV === "production" && !process.env.ALLOW_PGLITE) {
    throw new Error("DATABASE_URL is required in production.");
  }

  // Local development: embedded Postgres stored in ./.data/pglite
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { mkdirSync } = await import("node:fs");
  const dir = process.env.PGLITE_DIR ?? "./.data/pglite";
  mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  await client.waitReady;
  return {
    db: drizzle(client, { schema }) as unknown as DB,
    exec: (sql) => client.exec(sql),
  };
}

// Arbitrary constant: all app instances take the same lock while migrating.
const MIGRATION_LOCK = 727_274_001;

/**
 * Applies pending migrations. Safe when many serverless instances cold-start at once:
 * each migration runs in a transaction holding a Postgres advisory lock, and re-checks
 * whether it was applied after acquiring it, so it runs exactly once.
 */
async function migrate(state: DbState) {
  for (const m of migrations) {
    const id = m.id.replace(/[^a-z0-9_]/gi, "");
    if (m.sql.includes("$mig_sql$")) throw new Error(`Migration ${id} uses a reserved delimiter`);
    await state.exec(`
      begin;
      select pg_advisory_xact_lock(${MIGRATION_LOCK});
      create table if not exists _migrations (
        id text primary key,
        applied_at timestamptz not null default now()
      );
      do $mig$
      begin
        if not exists (select 1 from _migrations where id = '${id}') then
          execute $mig_sql$ ${m.sql} $mig_sql$;
          insert into _migrations (id) values ('${id}');
        end if;
      end
      $mig$;
      commit;
    `);
  }
}

export async function getDb(): Promise<DB> {
  // Every DB read is request-time data: never let it be baked into a prerendered shell.
  await connection();
  if (!globalForDb.__wgDb) {
    globalForDb.__wgDb = connect().then(async (state) => {
      await migrate(state);
      return state;
    });
    globalForDb.__wgDb.catch(() => {
      globalForDb.__wgDb = undefined;
    });
  }
  return (await globalForDb.__wgDb).db;
}

export { schema };

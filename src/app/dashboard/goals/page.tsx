import type { Metadata } from "next";
import { GoalForm } from "@/components/goal-form";
import { GoalRow } from "@/components/goal-row";
import { getGoalsWithProgress, requireWishlist } from "@/lib/data";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Goals" };

export default async function GoalsPage() {
  const { wishlist } = await requireWishlist();
  const goals = await getGoalsWithProgress(wishlist.id);
  const total = goals.reduce((s, g) => s + g.targetPaise, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Goals</h1>
        <p className="mt-1 text-ink-2">
          What you&rsquo;re saving for. Guests can pick one, or give to the general fund.
          {goals.length > 0 && <span className="text-muted"> Total target: {formatINR(total)}.</span>}
        </p>
      </div>

      {goals.length > 0 && (
        <ul className="space-y-3">
          {goals.map((g, i) => (
            <GoalRow key={g.id} goal={g} isFirst={i === 0} isLast={i === goals.length - 1} />
          ))}
        </ul>
      )}

      <section className="card p-5 sm:p-6">
        <h2 className="mb-4 font-semibold">{goals.length ? "Add another goal" : "Add your first goal"}</h2>
        <GoalForm />
      </section>
    </div>
  );
}

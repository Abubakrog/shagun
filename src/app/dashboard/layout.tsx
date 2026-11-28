import { LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { DashboardNav } from "@/components/dashboard-nav";
import { Logo } from "@/components/logo";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto max-w-5xl px-5">
          <div className="flex items-center justify-between py-4">
            <Logo href="/dashboard" />
            <form action={logout}>
              <button type="submit" className="btn btn-sm text-muted hover:text-ink">
                <LogOut className="size-4" /> Log out
              </button>
            </form>
          </div>
          <DashboardNav />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:py-10">{children}</main>
    </div>
  );
}

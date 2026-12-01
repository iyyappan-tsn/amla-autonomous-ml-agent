"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Boxes,
  ChevronRight,
  Database,
  LayoutDashboard,
  LogOut,
  Menu,
  PlayCircle,
  Settings,
  X,
} from "lucide-react";
import { Brand } from "./brand";
import { ThemeToggle } from "./theme-toggle";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Datasets", href: "/dataset-insights", icon: Database },
  { label: "Agent Activity", href: "/agent-activity", icon: Activity },
  { label: "Model Performance", href: "/algorithm-performance", icon: BarChart3 },
  { label: "Generated Models", href: "/generated-model", icon: Boxes },
  { label: "Predictions", href: "/predictions", icon: PlayCircle },
];

export function AppShell({
  title,
  eyebrow,
  description,
  children,
  action,
}: {
  title: string;
  eyebrow?: string;
  description?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [userEmail, setUserEmail] = useState("username@company.com");

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setUserEmail(data.user.email);
    });
  }, []);

  async function signOut() {
    const supabase = createClient();
    if (!supabase) {
      router.push("/");
      return;
    }
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const accountName = userEmail.split("@")[0].replace(/[._-]+/g, " ").trim() || "Workspace User";

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5">
        <Brand href="/dashboard" />
      </div>

      <nav className="flex-1 space-y-1 px-3" aria-label="Workspace navigation">
        <p className="px-3 pb-2 pt-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          Workspace
        </p>
        {navItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                active
                  ? "bg-brand-soft text-brand"
                  : "text-muted hover:bg-brand-soft/60 hover:text-ink",
              )}
            >
              <Icon className="size-[18px]" strokeWidth={2} />
              {item.label}
              {active && <ChevronRight className="ml-auto size-3.5" />}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line p-3">
        <Link
          href="/settings"
          onClick={() => setOpen(false)}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-muted transition hover:bg-brand-soft/60 hover:text-ink"
        >
          <Settings className="size-[18px]" />
          Settings
        </Link>
        <div className="mt-2 flex items-center gap-3 rounded-xl bg-subtle p-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white uppercase">
            {accountName.slice(0, 2)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-bold capitalize text-ink">{accountName}</span>
            <span className="block truncate text-[11px] text-muted">{userEmail}</span>
          </span>
          <button type="button" onClick={signOut} aria-label="Sign out" title="Sign out" className="text-muted hover:text-brand">
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-line bg-surface lg:block">
        {sidebar}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-line bg-surface shadow-2xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-5 grid size-8 place-items-center rounded-lg text-muted hover:bg-brand-soft"
            >
              <X className="size-4" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <div className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="grid size-9 place-items-center rounded-xl border border-line text-ink lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="size-4" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink">{title}</p>
            {eyebrow && <p className="font-mono text-[10px] uppercase tracking-wider text-brand">{eyebrow}</p>}
          </div>
          {action}
          <ThemeToggle />
        </div>

        <main className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 lg:px-8">
          {(description || action) && (
            <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
                <h1 className="text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl">{title}</h1>
                {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p>}
              </div>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

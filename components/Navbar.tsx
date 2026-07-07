"use client";

import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";

type NavbarProps = {
  onLogout: () => void;
  userName?: string | null;
};

export function Navbar({ onLogout, userName }: NavbarProps) {
  return (
    <header className="border-b border-slate-200 bg-white dark:border-cyan-900/70 dark:bg-[#101827]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700 dark:text-cyan-300">
            TaskFlow
          </p>
          <h1 className="mt-1 text-2xl font-semibold">Task dashboard</h1>
        </div>
        <div className="flex items-center gap-3">
          {userName ? (
            <span className="hidden text-sm text-slate-600 dark:text-slate-200 sm:inline">
              {userName}
            </span>
          ) : null}
          <ThemeToggle />
          <Button className="h-10" onClick={onLogout} variant="outline">
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { CompetitionProvider, useCompetition } from "./competition-context";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/competitions", label: "Competitions" },
  { href: "/admin/course", label: "Course" },
  { href: "/admin/players", label: "Players" },
  { href: "/admin/rounds", label: "Rounds" },
  { href: "/admin/scores", label: "Scores" },
  { href: "/admin/gallery", label: "Gallery" },
];

function AdminNav() {
  const router = useRouter();
  const pathname = usePathname();
  const { competitions, competitionId, switchCompetition } = useCompetition();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  }

  return (
    <>
      <nav className="bg-gradient-to-r from-emerald-800 to-emerald-600 text-white px-4 py-3 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-4 overflow-x-auto flex-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium whitespace-nowrap transition-colors ${
                  pathname === item.href
                    ? "text-white underline underline-offset-4"
                    : "text-emerald-100 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Mobile: app title */}
          <span className="md:hidden text-base font-bold tracking-tight">Golf Admin</span>

          <div className="flex items-center gap-2">
            {/* Competition selector — visible on both mobile and desktop */}
            {competitions.length > 0 && (
              <select
                value={competitionId || ""}
                onChange={(e) => switchCompetition(e.target.value)}
                className="text-sm bg-emerald-900/50 border border-emerald-500/30 rounded-lg px-2 py-1.5 text-white max-w-[140px] md:max-w-none"
              >
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}

            {/* Desktop logout */}
            <button
              onClick={handleLogout}
              className="hidden md:block text-sm font-medium whitespace-nowrap text-emerald-100 hover:text-white"
            >
              Logout
            </button>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMenuOpen(true)}
              className="md:hidden p-2 -mr-1 rounded-lg hover:bg-emerald-700/50 active:bg-emerald-700"
              aria-label="Open menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile slide-in drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMenuOpen(false)}
          />
          {/* Drawer */}
          <div className="absolute top-0 right-0 h-full w-72 bg-emerald-800 flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-4 py-4 border-b border-emerald-700/50">
              <span className="font-semibold text-white text-lg">Menu</span>
              <button
                onClick={() => setMenuOpen(false)}
                className="p-2 rounded-lg hover:bg-emerald-700/50 text-emerald-200"
                aria-label="Close menu"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center px-5 py-4 text-base font-medium transition-colors ${
                    pathname === item.href
                      ? "bg-emerald-700/70 text-white"
                      : "text-emerald-100 hover:bg-emerald-700/40 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="border-t border-emerald-700/50 p-4">
              <button
                onClick={handleLogout}
                className="w-full py-3 text-base font-medium text-emerald-200 hover:text-white text-left px-1"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <CompetitionProvider>
      <div className="min-h-screen bg-gray-50">
        <AdminNav />
        <main className="max-w-4xl mx-auto px-4 py-6">{children}</main>
      </div>
    </CompetitionProvider>
  );
}

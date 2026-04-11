"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CompetitionProvider, useCompetition } from "./competition-context";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/competitions", label: "Competitions" },
  { href: "/admin/course", label: "Course" },
  { href: "/admin/players", label: "Players" },
  { href: "/admin/rounds", label: "Rounds" },
  { href: "/admin/scores", label: "Scores" },
];

function AdminNav() {
  const router = useRouter();
  const { competitions, competitionId, switchCompetition } = useCompetition();

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  }

  return (
    <nav className="bg-gradient-to-r from-emerald-800 to-emerald-600 text-white px-4 py-3">
      <div className="max-w-4xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-4 overflow-x-auto">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium whitespace-nowrap hover:text-emerald-200"
            >
              {item.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-3 ml-4">
          {competitions.length > 0 && (
            <select
              value={competitionId || ""}
              onChange={(e) => switchCompetition(e.target.value)}
              className="text-sm bg-emerald-900/50 border border-emerald-500/30 rounded-lg px-2 py-1 text-white"
            >
              {competitions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={handleLogout}
            className="text-sm font-medium whitespace-nowrap hover:text-emerald-200"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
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

"use client";

import { useState, useEffect } from "react";
import type { Competition } from "@/lib/types";
import { setCompetitionId } from "@/lib/competition-cookie";

export default function CompetitionsPage() {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [name, setName] = useState("");

  async function loadCompetitions() {
    const res = await fetch("/api/admin/competitions");
    const data = await res.json();
    if (Array.isArray(data)) setCompetitions(data);
  }

  useEffect(() => {
    loadCompetitions();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await fetch("/api/admin/competitions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    setName("");
    loadCompetitions();
  }

  async function handleSetActive(id: string) {
    await fetch("/api/admin/competitions", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "active" }),
    });
    setCompetitionId(id);
    loadCompetitions();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this competition and ALL its data (course, players, rounds, scores)?")) return;
    await fetch("/api/admin/competitions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    loadCompetitions();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Competitions</h1>

      <form onSubmit={handleCreate} className="flex gap-2 mb-6">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Competition name (e.g. Lads Golf Trip 2026)"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
        >
          Create
        </button>
      </form>

      <ul className="space-y-2">
        {competitions.map((comp) => (
          <li key={comp.id} className="flex items-center gap-3 bg-white p-4 rounded-lg shadow-sm">
            <span className="flex-1 text-gray-900 font-medium">{comp.name}</span>
            <span
              className={`text-xs font-semibold px-2 py-1 rounded-full ${
                comp.status === "active"
                  ? "bg-green-100 text-green-700"
                  : "bg-gray-100 text-gray-500"
              }`}
            >
              {comp.status}
            </span>
            {comp.status !== "active" && (
              <button
                onClick={() => handleSetActive(comp.id)}
                className="text-sm text-blue-600 font-medium"
              >
                Set Active
              </button>
            )}
            <button
              onClick={() => handleDelete(comp.id)}
              className="text-sm text-red-600"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

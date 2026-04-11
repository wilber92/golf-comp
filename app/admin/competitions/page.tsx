"use client";

import { useState, useEffect } from "react";
import { useCompetition } from "@/app/admin/competition-context";
import type { Competition } from "@/lib/types";

export default function CompetitionsPage() {
  const { switchCompetition, refreshCompetitions } = useCompetition();
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [name, setName] = useState("");
  const [editingLimit, setEditingLimit] = useState<string | null>(null);
  const [limitValue, setLimitValue] = useState("");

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
    refreshCompetitions();
  }

  async function handleSetActive(id: string) {
    await fetch("/api/admin/competitions", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "active" }),
    });
    switchCompetition(id);
    loadCompetitions();
    refreshCompetitions();
  }

  async function handleSaveLimit(id: string) {
    const limit = parseInt(limitValue);
    if (isNaN(limit) || limit < 1) return;
    await fetch("/api/admin/competitions", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, player_limit: limit }),
    });
    setEditingLimit(null);
    loadCompetitions();
    refreshCompetitions();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this competition and ALL its data (course, players, rounds, scores)?")) return;
    await fetch("/api/admin/competitions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    loadCompetitions();
    refreshCompetitions();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Competitions</h1>

      <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-2 mb-6">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Competition name (e.g. Lads Golf Trip 2026)"
          className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-gray-900"
        />
        <button
          type="submit"
          className="w-full sm:w-auto px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 active:bg-green-800"
        >
          Create
        </button>
      </form>

      <ul className="space-y-3">
        {competitions.map((comp) => (
          <li key={comp.id} className="bg-white p-4 rounded-lg shadow-sm">
            {/* Name + status */}
            <div className="flex items-center gap-2 mb-3">
              <span className="flex-1 text-gray-900 font-medium text-base">{comp.name}</span>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                  comp.status === "active"
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                {comp.status}
              </span>
            </div>

            {/* Player limit row */}
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm text-gray-500">Player limit:</span>
              {editingLimit === comp.id ? (
                <>
                  <input
                    type="number"
                    value={limitValue}
                    onChange={(e) => setLimitValue(e.target.value)}
                    className="w-16 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-900"
                    min={1}
                    max={100}
                    autoFocus
                  />
                  <button
                    onClick={() => handleSaveLimit(comp.id)}
                    className="px-3 py-1.5 text-sm bg-green-50 text-green-700 rounded-lg border border-green-200 font-medium"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingLimit(null)}
                    className="px-3 py-1.5 text-sm bg-gray-100 text-gray-600 rounded-lg font-medium"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <span className="text-sm font-medium text-gray-700">{comp.player_limit}</span>
                  <button
                    onClick={() => { setEditingLimit(comp.id); setLimitValue(comp.player_limit.toString()); }}
                    className="px-3 py-1.5 text-sm bg-gray-100 text-gray-600 rounded-lg font-medium"
                  >
                    Edit
                  </button>
                </>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              {comp.status !== "active" && (
                <button
                  onClick={() => handleSetActive(comp.id)}
                  className="flex-1 sm:flex-none px-4 py-2.5 text-sm bg-blue-50 text-blue-600 rounded-lg font-medium border border-blue-200 active:bg-blue-100"
                >
                  Set Active
                </button>
              )}
              <button
                onClick={() => handleDelete(comp.id)}
                className="flex-1 sm:flex-none px-4 py-2.5 text-sm bg-red-50 text-red-600 rounded-lg font-medium border border-red-200 active:bg-red-100"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

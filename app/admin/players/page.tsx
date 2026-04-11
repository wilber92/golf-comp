"use client";

import { useState, useEffect } from "react";
import { useCompetition } from "@/app/admin/competition-context";
import type { Player, Competition } from "@/lib/types";

export default function PlayersPage() {
  const { competitionId: compId, competitions } = useCompetition();
  const playerLimit = competitions.find((c) => c.id === compId)?.player_limit ?? 16;
  const [players, setPlayers] = useState<Player[]>([]);
  const [name, setName] = useState("");
  const [handicap, setHandicap] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editHandicap, setEditHandicap] = useState("");
  const [editDrawNumber, setEditDrawNumber] = useState<string>("");
  const [otherCompetitions, setOtherCompetitions] = useState<Competition[]>([]);
  const [copyFromId, setCopyFromId] = useState("");
  const [copying, setCopying] = useState(false);

  async function loadPlayers() {
    if (!compId) return;
    const res = await fetch(`/api/admin/players?competition_id=${compId}`);
    const data = await res.json();
    if (Array.isArray(data)) setPlayers(data);
  }

  useEffect(() => {
    loadPlayers();
    setOtherCompetitions(competitions.filter((c: Competition) => c.id !== compId));
  }, [compId, competitions]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    if (!compId) return;
    await fetch("/api/admin/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ competition_id: compId, name: name.trim(), handicap: parseFloat(handicap) || 0 }),
    });
    setName("");
    setHandicap("");
    loadPlayers();
  }

  async function handleUpdate(id: string) {
    await fetch("/api/admin/players", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        name: editName.trim(),
        handicap: parseFloat(editHandicap) || 0,
        draw_number: editDrawNumber ? parseInt(editDrawNumber) : null,
      }),
    });
    setEditingId(null);
    loadPlayers();
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this player?")) return;
    await fetch("/api/admin/players", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    loadPlayers();
  }

  async function handleCopyPlayers() {
    if (!compId || !copyFromId) return;
    setCopying(true);
    await fetch("/api/admin/players/copy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from_competition_id: copyFromId, to_competition_id: compId }),
    });
    setCopying(false);
    setCopyFromId("");
    loadPlayers();
  }

  function startEdit(player: Player) {
    setEditingId(player.id);
    setEditName(player.name);
    setEditHandicap(player.handicap.toString());
    setEditDrawNumber(player.draw_number != null ? player.draw_number.toString() : "");
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        Players ({players.length}/{playerLimit})
      </h1>

      {/* Add player form */}
      <form onSubmit={handleAdd} className="mb-6">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Player name"
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-gray-900"
          />
          <div className="flex gap-2">
            <input
              type="number"
              value={handicap}
              onChange={(e) => setHandicap(e.target.value)}
              placeholder="Handicap"
              className="flex-1 sm:w-28 sm:flex-none px-4 py-3 border border-gray-300 rounded-lg text-gray-900"
              step="0.1"
            />
            <button
              type="submit"
              className="px-5 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 active:bg-green-800"
            >
              Add
            </button>
          </div>
        </div>
      </form>

      {/* Copy players */}
      {otherCompetitions.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-2 mb-6">
          <select
            value={copyFromId}
            onChange={(e) => setCopyFromId(e.target.value)}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-gray-900"
          >
            <option value="">Copy players from...</option>
            {otherCompetitions.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button
            onClick={handleCopyPlayers}
            disabled={!copyFromId || copying}
            className="w-full sm:w-auto px-5 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50"
          >
            {copying ? "Copying..." : "Copy"}
          </button>
        </div>
      )}

      <ul className="space-y-3">
        {players.map((player) => (
          <li key={player.id} className="bg-white p-4 rounded-lg shadow-sm">
            {editingId === player.id ? (
              /* Edit mode — stacked inputs */
              <div className="space-y-2">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Name"
                  className="w-full px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={editHandicap}
                    onChange={(e) => setEditHandicap(e.target.value)}
                    placeholder="Handicap"
                    className="flex-1 px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
                    step="0.1"
                  />
                  <select
                    value={editDrawNumber}
                    onChange={(e) => setEditDrawNumber(e.target.value)}
                    className="flex-1 px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
                  >
                    <option value="">No draw</option>
                    {Array.from({ length: 16 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => handleUpdate(player.id)}
                    className="flex-1 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 active:bg-green-800"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              /* Display mode */
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 flex items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700 shrink-0">
                  {player.draw_number ?? "–"}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 truncate">{player.name}</div>
                  <div className="text-sm text-gray-500">HC {player.handicap}</div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => startEdit(player)}
                    className="px-3 py-2 text-sm bg-blue-50 text-blue-600 rounded-lg border border-blue-200 font-medium active:bg-blue-100"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(player.id)}
                    className="px-3 py-2 text-sm bg-red-50 text-red-600 rounded-lg border border-red-200 font-medium active:bg-red-100"
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

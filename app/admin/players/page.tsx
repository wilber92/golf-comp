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
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Players ({players.length}/{playerLimit})</h1>

      <form onSubmit={handleAdd} className="flex gap-2 mb-6">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Player name"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
        />
        <input
          type="number"
          value={handicap}
          onChange={(e) => setHandicap(e.target.value)}
          placeholder="Handicap"
          className="w-24 px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
          step="0.1"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
        >
          Add
        </button>
      </form>

      {otherCompetitions.length > 0 && (
        <div className="flex gap-2 mb-6 items-center">
          <select
            value={copyFromId}
            onChange={(e) => setCopyFromId(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
          >
            <option value="">Copy players from...</option>
            {otherCompetitions.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button
            onClick={handleCopyPlayers}
            disabled={!copyFromId || copying}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {copying ? "Copying..." : "Copy"}
          </button>
        </div>
      )}

      <ul className="space-y-2">
        {players.map((player) => (
          <li key={player.id} className="flex items-center gap-3 bg-white p-3 rounded-lg shadow-sm">
            {editingId === player.id ? (
              <>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="flex-1 px-3 py-1 border border-gray-300 rounded text-gray-900"
                />
                <input
                  type="number"
                  value={editHandicap}
                  onChange={(e) => setEditHandicap(e.target.value)}
                  className="w-20 px-3 py-1 border border-gray-300 rounded text-gray-900"
                  step="0.1"
                />
                <select
                  value={editDrawNumber}
                  onChange={(e) => setEditDrawNumber(e.target.value)}
                  className="w-24 px-3 py-1 border border-gray-300 rounded text-gray-900"
                >
                  <option value="">No draw</option>
                  {Array.from({ length: 16 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <button
                  onClick={() => handleUpdate(player.id)}
                  className="text-sm text-green-600 font-medium"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditingId(null)}
                  className="text-sm text-gray-500"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <span className="w-8 text-center text-sm font-bold text-gray-700">
                  {player.draw_number ?? "–"}
                </span>
                <span className="flex-1 text-gray-900 font-medium">{player.name}</span>
                <span className="text-sm text-gray-500">HC {player.handicap}</span>
                <button onClick={() => startEdit(player)} className="text-sm text-blue-600">
                  Edit
                </button>
                <button onClick={() => handleDelete(player.id)} className="text-sm text-red-600">
                  Remove
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

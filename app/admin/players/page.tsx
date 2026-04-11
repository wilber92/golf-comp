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
  // Local handicap values while typing (saves on blur)
  const [localHC, setLocalHC] = useState<Record<string, string>>({});
  // Inline name editing
  const [editNameId, setEditNameId] = useState<string | null>(null);
  const [editNameVal, setEditNameVal] = useState("");
  const [otherCompetitions, setOtherCompetitions] = useState<Competition[]>([]);
  const [copyFromId, setCopyFromId] = useState("");
  const [copying, setCopying] = useState(false);

  async function loadPlayers() {
    if (!compId) return;
    const res = await fetch(`/api/admin/players?competition_id=${compId}`);
    const data = await res.json();
    if (Array.isArray(data)) {
      setPlayers(data);
      const hcMap: Record<string, string> = {};
      data.forEach((p: Player) => { hcMap[p.id] = p.handicap.toString(); });
      setLocalHC(hcMap);
    }
  }

  useEffect(() => {
    loadPlayers();
    setOtherCompetitions(competitions.filter((c: Competition) => c.id !== compId));
  }, [compId, competitions]);

  async function patchPlayer(player: Player, changes: Partial<Player>) {
    const updated = { ...player, ...changes };
    // Optimistic update
    setPlayers((prev) => prev.map((p) => (p.id === player.id ? updated : p)));
    await fetch("/api/admin/players", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: player.id,
        name: updated.name,
        handicap: updated.handicap,
        draw_number: updated.draw_number ?? null,
      }),
    });
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !compId) return;
    await fetch("/api/admin/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        competition_id: compId,
        name: name.trim(),
        handicap: parseFloat(handicap) || 0,
      }),
    });
    setName("");
    setHandicap("");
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

      {/* Column headers */}
      {players.length > 0 && (
        <div className="flex items-center gap-2 px-3 mb-1 text-xs font-medium text-gray-400 uppercase tracking-wide">
          <span className="w-14 text-center">Draw</span>
          <span className="flex-1 min-w-0">Name</span>
          <span className="w-20 text-center">HC</span>
          <span className="w-16" />
        </div>
      )}

      <ul className="space-y-2">
        {players.map((player) => (
          <li key={player.id} className="bg-white rounded-lg shadow-sm">
            <div className="flex items-center gap-2 p-2">
              {/* Draw number — saves on change */}
              <select
                value={player.draw_number ?? ""}
                onChange={(e) =>
                  patchPlayer(player, {
                    draw_number: e.target.value ? parseInt(e.target.value) : null,
                  })
                }
                className="w-14 px-1 py-2 border border-gray-300 rounded-lg text-gray-900 text-sm font-bold text-center bg-emerald-50 border-emerald-200"
                title="Draw number"
              >
                <option value="">–</option>
                {Array.from({ length: 16 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>

              {/* Name — tap to edit inline */}
              <div className="flex-1 min-w-0">
                {editNameId === player.id ? (
                  <input
                    type="text"
                    value={editNameVal}
                    autoFocus
                    onChange={(e) => setEditNameVal(e.target.value)}
                    onBlur={() => {
                      if (editNameVal.trim()) patchPlayer(player, { name: editNameVal.trim() });
                      setEditNameId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                      if (e.key === "Escape") setEditNameId(null);
                    }}
                    className="w-full px-2 py-1 border border-blue-400 rounded-lg text-gray-900 font-medium"
                  />
                ) : (
                  <button
                    onClick={() => {
                      setEditNameId(player.id);
                      setEditNameVal(player.name);
                    }}
                    className="font-medium text-gray-900 truncate text-left w-full hover:text-blue-600 px-1"
                    title="Tap to edit name"
                  >
                    {player.name}
                  </button>
                )}
              </div>

              {/* Handicap — saves on blur */}
              <input
                type="number"
                value={localHC[player.id] ?? player.handicap}
                onChange={(e) =>
                  setLocalHC((prev) => ({ ...prev, [player.id]: e.target.value }))
                }
                onBlur={(e) => {
                  const val = parseFloat(e.target.value);
                  if (!isNaN(val)) patchPlayer(player, { handicap: val });
                  else setLocalHC((prev) => ({ ...prev, [player.id]: player.handicap.toString() }));
                }}
                step="0.1"
                className="w-20 px-2 py-2 border border-gray-300 rounded-lg text-gray-900 text-sm text-center"
                title="Handicap"
              />

              {/* Remove */}
              <button
                onClick={() => handleDelete(player.id)}
                className="w-16 py-2 text-sm bg-red-50 text-red-600 rounded-lg border border-red-200 font-medium active:bg-red-100 shrink-0"
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

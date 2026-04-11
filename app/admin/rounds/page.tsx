"use client";

import { useState, useEffect } from "react";
import { getCompetitionId } from "@/lib/competition-cookie";
import type { Round, Player } from "@/lib/types";

type PairingWithPlayers = {
  id: string;
  round_id: string;
  group_number: number;
  tee_time: string | null;
  player_ids: string[];
};

export default function RoundsPage() {
  const [rounds, setRounds] = useState<Round[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedRoundId, setSelectedRoundId] = useState<string | null>(null);
  const [pairings, setPairings] = useState<PairingWithPlayers[]>([]);

  const [roundName, setRoundName] = useState("");
  const [roundFormat, setRoundFormat] = useState("singles_stableford");

  const [newGroupNumber, setNewGroupNumber] = useState(1);
  const [newTeeTime, setNewTeeTime] = useState("");
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);

  async function loadRounds() {
    const compId = getCompetitionId();
    if (!compId) return;
    const res = await fetch(`/api/admin/rounds?competition_id=${compId}`);
    const data = await res.json();
    if (Array.isArray(data)) setRounds(data);
  }

  async function loadPlayers() {
    const compId = getCompetitionId();
    if (!compId) return;
    const res = await fetch(`/api/admin/players?competition_id=${compId}`);
    const data = await res.json();
    if (Array.isArray(data)) setPlayers(data);
  }

  async function loadPairings(roundId: string) {
    const res = await fetch(`/api/admin/pairings?round_id=${roundId}`);
    const data = await res.json();
    if (Array.isArray(data)) setPairings(data);
  }

  useEffect(() => {
    loadRounds();
    loadPlayers();
  }, []);

  useEffect(() => {
    if (selectedRoundId) loadPairings(selectedRoundId);
  }, [selectedRoundId]);

  async function handleAddRound(e: React.FormEvent) {
    e.preventDefault();
    if (!roundName.trim()) return;
    const compId = getCompetitionId();
    if (!compId) return;
    await fetch("/api/admin/rounds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        competition_id: compId,
        name: roundName.trim(),
        format: roundFormat,
        order: rounds.length,
      }),
    });
    setRoundName("");
    loadRounds();
  }

  async function handleDeleteRound(id: string) {
    if (!confirm("Delete this round and all its pairings?")) return;
    await fetch("/api/admin/rounds", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (selectedRoundId === id) {
      setSelectedRoundId(null);
      setPairings([]);
    }
    loadRounds();
  }

  async function handleAddPairing(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRoundId || selectedPlayerIds.length === 0) return;
    await fetch("/api/admin/pairings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        round_id: selectedRoundId,
        group_number: newGroupNumber,
        tee_time: newTeeTime || null,
        player_ids: selectedPlayerIds,
      }),
    });
    setSelectedPlayerIds([]);
    setNewGroupNumber((prev) => prev + 1);
    setNewTeeTime("");
    loadPairings(selectedRoundId);
  }

  async function handleDeletePairing(id: string) {
    if (!confirm("Remove this group?")) return;
    await fetch("/api/admin/pairings", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (selectedRoundId) loadPairings(selectedRoundId);
  }

  function togglePlayer(playerId: string) {
    setSelectedPlayerIds((prev) =>
      prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId]
    );
  }

  const assignedPlayerIds = pairings.flatMap((p) => p.player_ids);

  function playerName(id: string) {
    return players.find((p) => p.id === id)?.name ?? "Unknown";
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Rounds & Pairings</h1>

      <form onSubmit={handleAddRound} className="flex gap-2 mb-4">
        <input
          type="text"
          value={roundName}
          onChange={(e) => setRoundName(e.target.value)}
          placeholder="Round name (e.g. Singles AM)"
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
        />
        <select
          value={roundFormat}
          onChange={(e) => setRoundFormat(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
        >
          <option value="singles_stableford">Singles</option>
          <option value="pairs_stableford">Pairs</option>
        </select>
        <button
          type="submit"
          className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
        >
          Add Round
        </button>
      </form>

      <div className="flex gap-2 mb-6 flex-wrap">
        {rounds.map((round) => (
          <div key={round.id} className="flex items-center gap-1">
            <button
              onClick={() => setSelectedRoundId(round.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                selectedRoundId === round.id
                  ? "bg-green-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300"
              }`}
            >
              {round.name}
            </button>
            <button
              onClick={() => handleDeleteRound(round.id)}
              className="text-red-500 text-xs px-1"
            >
              x
            </button>
          </div>
        ))}
      </div>

      {selectedRoundId && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Pairings for {rounds.find((r) => r.id === selectedRoundId)?.name}
          </h2>

          <div className="space-y-3 mb-6">
            {pairings.map((pairing) => (
              <div key={pairing.id} className="bg-white p-4 rounded-lg shadow-sm flex items-start justify-between">
                <div>
                  <div className="font-medium text-gray-900">
                    Group {pairing.group_number}
                    {pairing.tee_time && (
                      <span className="text-sm text-gray-500 ml-2">{pairing.tee_time}</span>
                    )}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    {pairing.player_ids.map((pid) => playerName(pid)).join(", ")}
                  </div>
                </div>
                <button
                  onClick={() => handleDeletePairing(pairing.id)}
                  className="text-sm text-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddPairing} className="bg-gray-100 p-4 rounded-lg">
            <h3 className="font-medium text-gray-900 mb-3">Add Group</h3>
            <div className="flex gap-3 mb-3">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Group #</label>
                <input
                  type="number"
                  value={newGroupNumber}
                  onChange={(e) => setNewGroupNumber(parseInt(e.target.value) || 1)}
                  className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                  min={1}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Tee Time</label>
                <input
                  type="text"
                  value={newTeeTime}
                  onChange={(e) => setNewTeeTime(e.target.value)}
                  placeholder="e.g. 08:30"
                  className="w-28 px-3 py-2 border border-gray-300 rounded-lg text-gray-900"
                />
              </div>
            </div>
            <div className="mb-3">
              <label className="block text-xs text-gray-600 mb-1">Select Players</label>
              <div className="flex flex-wrap gap-2">
                {players
                  .filter((p) => !assignedPlayerIds.includes(p.id))
                  .map((player) => (
                    <button
                      key={player.id}
                      type="button"
                      onClick={() => togglePlayer(player.id)}
                      className={`px-3 py-1 rounded-full text-sm ${
                        selectedPlayerIds.includes(player.id)
                          ? "bg-green-600 text-white"
                          : "bg-white text-gray-700 border border-gray-300"
                      }`}
                    >
                      {player.name}
                    </button>
                  ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={selectedPlayerIds.length === 0}
              className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
            >
              Add Group
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useCompetition } from "@/app/admin/competition-context";
import type { Round, Player } from "@/lib/types";

type PairingWithPlayers = {
  id: string;
  round_id: string;
  group_number: number;
  tee_time: string | null;
  player_ids: string[];
};

export default function RoundsPage() {
  const { competitionId: compId } = useCompetition();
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
    if (!compId) return;
    const res = await fetch(`/api/admin/rounds?competition_id=${compId}`);
    const data = await res.json();
    if (Array.isArray(data)) setRounds(data);
  }

  async function loadPlayers() {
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
    setSelectedRoundId(null);
    setPairings([]);
    loadRounds();
    loadPlayers();
  }, [compId]);

  useEffect(() => {
    if (selectedRoundId) loadPairings(selectedRoundId);
  }, [selectedRoundId]);

  async function handleAddRound(e: React.FormEvent) {
    e.preventDefault();
    if (!roundName.trim()) return;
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

      {/* Add round form — stacks on mobile */}
      <form onSubmit={handleAddRound} className="mb-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={roundName}
            onChange={(e) => setRoundName(e.target.value)}
            placeholder="Round name (e.g. Singles AM)"
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-gray-900"
          />
          <select
            value={roundFormat}
            onChange={(e) => setRoundFormat(e.target.value)}
            className="sm:w-36 px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
          >
            <option value="singles_stableford">Singles</option>
            <option value="pairs_stableford">Pairs</option>
          </select>
          <button
            type="submit"
            className="w-full sm:w-auto px-5 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 active:bg-green-800"
          >
            Add Round
          </button>
        </div>
      </form>

      {/* Round selector tabs — horizontal scroll, no wrap */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {rounds.map((round) => (
          <div key={round.id} className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setSelectedRoundId(round.id)}
              className={`px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                selectedRoundId === round.id
                  ? "bg-green-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300 active:bg-gray-50"
              }`}
            >
              {round.name}
            </button>
            <button
              onClick={() => handleDeleteRound(round.id)}
              className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg active:bg-red-100"
              title="Delete round"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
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
              <div key={pairing.id} className="bg-white p-4 rounded-lg shadow-sm flex items-start justify-between gap-3">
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
                  className="shrink-0 px-3 py-2 text-sm bg-red-50 text-red-600 rounded-lg border border-red-200 font-medium active:bg-red-100"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          {/* Add group form — stacks on mobile */}
          <form onSubmit={handleAddPairing} className="bg-gray-100 p-4 rounded-lg">
            <h3 className="font-medium text-gray-900 mb-3">Add Group</h3>
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="flex gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Group #</label>
                  <input
                    type="number"
                    value={newGroupNumber}
                    onChange={(e) => setNewGroupNumber(parseInt(e.target.value) || 1)}
                    className="w-20 px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
                    min={1}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Tee Time</label>
                  <input
                    type="time"
                    value={newTeeTime}
                    onChange={(e) => setNewTeeTime(e.target.value)}
                    className="w-36 px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
                  />
                </div>
              </div>
            </div>
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-600 mb-2">Select Players</label>
              <div className="flex flex-wrap gap-2">
                {players
                  .filter((p) => !assignedPlayerIds.includes(p.id))
                  .map((player) => (
                    <button
                      key={player.id}
                      type="button"
                      onClick={() => togglePlayer(player.id)}
                      className={`px-4 py-2.5 rounded-full text-sm font-medium transition-colors ${
                        selectedPlayerIds.includes(player.id)
                          ? "bg-green-600 text-white active:bg-green-700"
                          : "bg-white text-gray-700 border border-gray-300 active:bg-gray-50"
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
              className="w-full sm:w-auto px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 active:bg-green-800 disabled:opacity-50"
            >
              Add Group
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

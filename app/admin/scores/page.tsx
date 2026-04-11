"use client";

import { useState, useEffect } from "react";
import { useCompetition } from "@/app/admin/competition-context";
import { front9, back9, roundTotal } from "@/lib/scoring";
import type { Round, Player, Score } from "@/lib/types";

export default function ScoresPage() {
  const { competitionId: compId } = useCompetition();
  const [rounds, setRounds] = useState<Round[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedRoundId, setSelectedRoundId] = useState<string | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [holeScores, setHoleScores] = useState<number[]>(Array(18).fill(0));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!compId) return;
    setSelectedRoundId(null);
    setSelectedPlayerId(null);
    setHoleScores(Array(18).fill(0));
    fetch(`/api/admin/rounds?competition_id=${compId}`).then((r) => r.json()).then((d) => {
      if (Array.isArray(d)) setRounds(d);
    });
    fetch(`/api/admin/players?competition_id=${compId}`).then((r) => r.json()).then((d) => {
      if (Array.isArray(d)) setPlayers(d);
    });
  }, [compId]);

  useEffect(() => {
    if (!selectedRoundId || !selectedPlayerId) return;
    fetch(`/api/admin/scores?round_id=${selectedRoundId}&player_id=${selectedPlayerId}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          const scores = Array(18).fill(0);
          data.forEach((s: Score) => {
            if (s.hole_number >= 1 && s.hole_number <= 18) {
              scores[s.hole_number - 1] = s.stableford_points;
            }
          });
          setHoleScores(scores);
        }
      });
  }, [selectedRoundId, selectedPlayerId]);

  function updateScore(index: number, value: string) {
    setHoleScores((prev) => {
      const updated = [...prev];
      updated[index] = parseInt(value) || 0;
      return updated;
    });
  }

  async function handleSave() {
    if (!selectedRoundId || !selectedPlayerId) return;
    setSaving(true);
    setMessage("");

    const scores = holeScores.map((points, i) => ({
      hole_number: i + 1,
      stableford_points: points,
    }));

    const res = await fetch("/api/admin/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        round_id: selectedRoundId,
        player_id: selectedPlayerId,
        scores,
      }),
    });

    setSaving(false);
    setMessage(res.ok ? "Saved!" : "Error saving");
  }

  const scoreObjects: Score[] = holeScores.map((points, i) => ({
    id: "",
    round_id: selectedRoundId || "",
    player_id: selectedPlayerId || "",
    hole_number: i + 1,
    stableford_points: points,
  }));

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Enter Scores</h1>

      <div className="flex gap-3 mb-6">
        <select
          value={selectedRoundId || ""}
          onChange={(e) => {
            setSelectedRoundId(e.target.value || null);
            setSelectedPlayerId(null);
            setHoleScores(Array(18).fill(0));
            setMessage("");
          }}
          className="px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
        >
          <option value="">Select round...</option>
          {rounds.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>

        <select
          value={selectedPlayerId || ""}
          onChange={(e) => {
            setSelectedPlayerId(e.target.value || null);
            setMessage("");
          }}
          className="px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
          disabled={!selectedRoundId}
        >
          <option value="">Select player...</option>
          {players.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      {selectedRoundId && selectedPlayerId && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600">
                  <th className="py-2 pr-3">Hole</th>
                  <th className="py-2">Points</th>
                </tr>
              </thead>
              <tbody>
                {holeScores.map((score, i) => (
                  <tr
                    key={i}
                    className={i === 8 ? "border-b-2 border-gray-300" : ""}
                  >
                    <td className="py-1 pr-3 font-medium text-gray-900">{i + 1}</td>
                    <td className="py-1">
                      <input
                        type="number"
                        value={score}
                        onChange={(e) => updateScore(i, e.target.value)}
                        className="w-20 px-2 py-1 border border-gray-300 rounded text-gray-900"
                        min={0}
                        max={6}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 bg-white p-4 rounded-lg shadow-sm">
            <div className="flex gap-6 text-sm">
              <div>
                <span className="text-gray-500">Front 9:</span>{" "}
                <span className="font-bold text-gray-900">{front9(scoreObjects)}</span>
              </div>
              <div>
                <span className="text-gray-500">Back 9:</span>{" "}
                <span className="font-bold text-gray-900">{back9(scoreObjects)}</span>
              </div>
              <div>
                <span className="text-gray-500">Total:</span>{" "}
                <span className="font-bold text-gray-900">{roundTotal(scoreObjects)}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Scores"}
            </button>
            {message && <span className="text-sm text-gray-600">{message}</span>}
          </div>
        </>
      )}
    </div>
  );
}

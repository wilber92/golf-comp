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

  function updateScore(index: number, value: number) {
    setHoleScores((prev) => {
      const updated = [...prev];
      updated[index] = value;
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

      {/* Round + player selectors — stacked on mobile */}
      <div className="flex flex-col gap-3 mb-6">
        <select
          value={selectedRoundId || ""}
          onChange={(e) => {
            setSelectedRoundId(e.target.value || null);
            setSelectedPlayerId(null);
            setHoleScores(Array(18).fill(0));
            setMessage("");
          }}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900"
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
          className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900"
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
          {/* Score entry — stepper buttons for easy mobile tapping */}
          <div className="bg-white rounded-lg shadow-sm overflow-hidden mb-4">
            {holeScores.map((score, i) => (
              <div
                key={i}
                className={`flex items-center justify-between px-4 py-3 ${
                  i % 2 === 0 ? "bg-white" : "bg-gray-50"
                } ${i === 8 ? "border-b-4 border-emerald-200" : "border-b border-gray-100"}`}
              >
                <span className="text-base font-semibold text-gray-700 w-16">
                  Hole {i + 1}
                </span>
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => updateScore(i, Math.max(0, score - 1))}
                    className="w-11 h-11 rounded-full bg-gray-200 text-gray-800 text-2xl font-bold flex items-center justify-center active:bg-gray-300 select-none"
                  >
                    −
                  </button>
                  <span className="w-7 text-center text-xl font-bold text-gray-900 tabular-nums">
                    {score}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateScore(i, Math.min(6, score + 1))}
                    className="w-11 h-11 rounded-full bg-emerald-600 text-white text-2xl font-bold flex items-center justify-center active:bg-emerald-700 select-none"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Score summary */}
          <div className="bg-white p-4 rounded-lg shadow-sm mb-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-xs text-gray-500 mb-0.5">Front 9</div>
                <div className="text-2xl font-bold text-gray-900">{front9(scoreObjects)}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-0.5">Back 9</div>
                <div className="text-2xl font-bold text-gray-900">{back9(scoreObjects)}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-0.5">Total</div>
                <div className="text-2xl font-bold text-emerald-700">{roundTotal(scoreObjects)}</div>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full sm:w-auto px-8 py-3.5 bg-green-600 text-white rounded-lg font-semibold text-base hover:bg-green-700 active:bg-green-800 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Scores"}
            </button>
            {message && (
              <span className={`text-sm font-medium text-center sm:text-left ${message === "Saved!" ? "text-green-600" : "text-red-600"}`}>
                {message}
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

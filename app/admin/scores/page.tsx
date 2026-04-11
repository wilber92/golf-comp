"use client";

import { useState, useEffect } from "react";
import { useCompetition } from "@/app/admin/competition-context";
import { SCHEDULE } from "@/lib/schedule-template";
import type { Round, Player, Score } from "@/lib/types";

type Pairing = {
  id: string;
  round_id: string;
  group_number: number;
  tee_time: string | null;
  player_ids: string[];
};

type PlayerScores = { f9: number; b9: number };

interface PlayerRowProps {
  player: Player;
  scores: Map<string, PlayerScores>;
  saving: Set<string>;
  saved: Set<string>;
  hasBack9: boolean;
  onUpdate: (playerId: string, field: "f9" | "b9", raw: string) => void;
  onSave: (playerId: string) => void;
}

function PlayerRow({
  player,
  scores,
  saving,
  saved,
  hasBack9,
  onUpdate,
  onSave,
}: PlayerRowProps) {
  const ps = scores.get(player.id) || { f9: 0, b9: 0 };
  const isSaving = saving.has(player.id);
  const isSaved = saved.has(player.id);

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 border-b border-gray-100 last:border-b-0">
      <span className="flex-1 text-sm font-medium text-gray-800 min-w-0 truncate">
        {player.name}
      </span>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-xs text-gray-500 font-medium">F9</span>
        <input
          type="number"
          min={0}
          max={27}
          value={ps.f9}
          onChange={(e) => onUpdate(player.id, "f9", e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={() => onSave(player.id)}
          className="w-14 px-2 py-1.5 text-center border border-gray-300 rounded text-gray-900 text-sm font-bold focus:outline-none focus:border-emerald-500"
        />
        {hasBack9 && (
          <>
            <span className="text-xs text-gray-500 font-medium">B9</span>
            <input
              type="number"
              min={0}
              max={27}
              value={ps.b9}
              onChange={(e) => onUpdate(player.id, "b9", e.target.value)}
              onFocus={(e) => e.target.select()}
              onBlur={() => onSave(player.id)}
              className="w-14 px-2 py-1.5 text-center border border-gray-300 rounded text-gray-900 text-sm font-bold focus:outline-none focus:border-emerald-500"
            />
          </>
        )}
        <span className="w-5 text-center">
          {isSaving ? (
            <span className="text-gray-300 text-sm">…</span>
          ) : isSaved ? (
            <span className="text-green-500 text-base">✓</span>
          ) : null}
        </span>
      </div>
    </div>
  );
}

export default function ScoresPage() {
  const { competitionId: compId } = useCompetition();
  const [rounds, setRounds] = useState<Round[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedRoundId, setSelectedRoundId] = useState<string | null>(null);
  const [pairings, setPairings] = useState<Pairing[]>([]);
  const [scores, setScores] = useState<Map<string, PlayerScores>>(new Map());
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (!compId) return;
    setSelectedRoundId(null);
    fetch(`/api/admin/rounds?competition_id=${compId}`)
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d)) setRounds(d); });
    fetch(`/api/admin/players?competition_id=${compId}`)
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d)) setPlayers(d); });
  }, [compId]);

  useEffect(() => {
    if (!selectedRoundId) {
      setPairings([]);
      setScores(new Map());
      setSaved(new Set());
      return;
    }

    Promise.all([
      fetch(`/api/admin/pairings?round_id=${selectedRoundId}`).then((r) => r.json()),
      fetch(`/api/admin/scores?round_id=${selectedRoundId}`).then((r) => r.json()),
    ]).then(([pairingsData, scoresData]) => {
      if (Array.isArray(pairingsData)) {
        setPairings([...pairingsData].sort((a, b) => a.group_number - b.group_number));
      }
      if (Array.isArray(scoresData)) {
        const map = new Map<string, PlayerScores>();
        for (const s of scoresData as Score[]) {
          const prev = map.get(s.player_id) || { f9: 0, b9: 0 };
          if (s.hole_number >= 1 && s.hole_number <= 9) {
            prev.f9 += s.stableford_points;
          } else if (s.hole_number >= 10 && s.hole_number <= 18) {
            prev.b9 += s.stableford_points;
          }
          map.set(s.player_id, { ...prev });
        }
        setScores(map);
      }
    });
  }, [selectedRoundId]);

  const selectedRound = rounds.find((r) => r.id === selectedRoundId) ?? null;
  const hasBack9 =
    selectedRound == null ||
    selectedRound.hole_end == null ||
    selectedRound.hole_end > 9;

  function updateScore(playerId: string, field: "f9" | "b9", raw: string) {
    const value = raw === "" ? 0 : Math.max(0, Math.min(27, parseInt(raw) || 0));
    setScores((prev) => {
      const next = new Map(prev);
      const existing = next.get(playerId) || { f9: 0, b9: 0 };
      next.set(playerId, { ...existing, [field]: value });
      return next;
    });
    setSaved((prev) => {
      const next = new Set(prev);
      next.delete(playerId);
      return next;
    });
  }

  async function savePlayer(playerId: string) {
    if (!selectedRoundId) return;
    setSaving((prev) => new Set(prev).add(playerId));

    const ps = scores.get(playerId) || { f9: 0, b9: 0 };
    // Store F9 total in hole 1, B9 total in hole 10; zeros for all others
    const holeScores = Array(18).fill(0);
    holeScores[0] = ps.f9;
    if (hasBack9) holeScores[9] = ps.b9;

    const res = await fetch("/api/admin/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        round_id: selectedRoundId,
        player_id: playerId,
        scores: holeScores.map((points, i) => ({
          hole_number: i + 1,
          stableford_points: points,
        })),
      }),
    });

    setSaving((prev) => {
      const next = new Set(prev);
      next.delete(playerId);
      return next;
    });
    if (res.ok) {
      setSaved((prev) => new Set(prev).add(playerId));
    }
  }

  async function togglePublish() {
    if (!selectedRound) return;
    setPublishing(true);
    const res = await fetch("/api/admin/rounds", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: selectedRound.id,
        scores_published: !selectedRound.scores_published,
      }),
    });
    if (res.ok) {
      const updated = await res.json();
      setRounds((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    }
    setPublishing(false);
  }

  // Build display groups: SCHEDULE template → DB pairings → draw groups of 4 → flat
  const groups: Array<{ label: string; players: Player[] }> = (() => {
    // 1. Match round name to a SCHEDULE session and use its group composition
    if (selectedRound) {
      const session = SCHEDULE.find(
        (s) => s.name.toLowerCase().trim() === selectedRound.name.toLowerCase().trim()
      );
      if (session) {
        const pairsSegment = session.segments.find((s) => !s.isSingles);
        if (pairsSegment) {
          const result: Array<{ label: string; players: Player[] }> = [];
          const usedIds = new Set<string>();
          pairsSegment.matches.forEach((match, groupIdx) => {
            const drawNums = [...match.team1, ...match.team2];
            const gp = drawNums
              .map((d) => players.find((p) => p.draw_number === d))
              .filter(Boolean) as Player[];
            if (gp.length > 0) {
              result.push({ label: `Group ${groupIdx + 1}`, players: gp });
              gp.forEach((p) => usedIds.add(p.id));
            }
          });
          const leftover = players.filter((p) => !usedIds.has(p.id));
          if (leftover.length > 0) result.push({ label: "Unassigned", players: leftover });
          if (result.length > 0) return result;
        }
      }
    }

    // 2. Fall back to DB pairings (if player_ids are populated)
    if (pairings.length > 0) {
      const result: Array<{ label: string; players: Player[] }> = [];
      const pairedIds = new Set<string>();
      for (const pairing of pairings) {
        const gp = pairing.player_ids
          .map((id) => players.find((p) => p.id === id))
          .filter(Boolean) as Player[];
        if (gp.length > 0) {
          result.push({ label: `Group ${pairing.group_number}`, players: gp });
          gp.forEach((p) => pairedIds.add(p.id));
        }
      }
      const leftover = players.filter((p) => !pairedIds.has(p.id));
      if (leftover.length > 0) result.push({ label: "Unassigned", players: leftover });
      if (result.length > 0) return result;
    }

    // 3. Draw-number groups of 4
    const withDraw = [...players]
      .filter((p) => p.draw_number != null)
      .sort((a, b) => (a.draw_number ?? 0) - (b.draw_number ?? 0));
    const withoutDraw = players.filter((p) => p.draw_number == null);
    if (withDraw.length > 0) {
      const result: Array<{ label: string; players: Player[] }> = [];
      for (let i = 0; i < withDraw.length; i += 4) {
        result.push({ label: `Group ${Math.floor(i / 4) + 1}`, players: withDraw.slice(i, i + 4) });
      }
      if (withoutDraw.length > 0) result.push({ label: "Unassigned", players: withoutDraw });
      return result;
    }

    return players.length > 0 ? [{ label: "", players }] : [];
  })();

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Enter Scores</h1>

      <div className="mb-6">
        <select
          value={selectedRoundId || ""}
          onChange={(e) => {
            setSelectedRoundId(e.target.value || null);
            setSaved(new Set());
          }}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900"
        >
          <option value="">Select round...</option>
          {rounds.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      {selectedRound && (
        <div className="flex items-center gap-3 mb-6 px-4 py-3 bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`inline-block w-2 h-2 rounded-full ${
                  selectedRound.scores_published ? "bg-green-500" : "bg-gray-300"
                }`}
              />
              <span className="text-sm font-medium text-gray-700">
                {selectedRound.scores_published ? "Published" : "Not published"}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5 ml-4">
              {selectedRound.scores_published
                ? "Scores are live on the leaderboard."
                : "Scores are saved but hidden from the leaderboard."}
            </p>
          </div>
          <button
            onClick={togglePublish}
            disabled={publishing}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors shrink-0 ${
              selectedRound.scores_published
                ? "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200"
                : "bg-emerald-600 text-white hover:bg-emerald-700"
            } disabled:opacity-50`}
          >
            {publishing
              ? "..."
              : selectedRound.scores_published
              ? "Unpublish"
              : "Publish Scores"}
          </button>
        </div>
      )}

      {selectedRoundId && (
        <div className="space-y-4">
          {groups.map((group, i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm overflow-hidden">
              {group.label && (
                <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    {group.label}
                  </span>
                </div>
              )}
              {group.players.map((player) => (
                <PlayerRow
                  key={player.id}
                  player={player}
                  scores={scores}
                  saving={saving}
                  saved={saved}
                  hasBack9={hasBack9}
                  onUpdate={updateScore}
                  onSave={savePlayer}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

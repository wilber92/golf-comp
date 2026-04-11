"use client";

import { useState, useEffect } from "react";
import { useCompetition } from "@/app/admin/competition-context";
import type { Round, Player, Course } from "@/lib/types";
import { SCHEDULE } from "@/lib/schedule-template";

type PairingWithPlayers = {
  id: string;
  round_id: string;
  group_number: number;
  tee_time: string | null;
  player_ids: string[];
};

type HoleRange = "front9" | "back9" | "full18";

function holeRangeToValues(range: HoleRange): { hole_start: number; hole_end: number } {
  if (range === "front9") return { hole_start: 1, hole_end: 9 };
  if (range === "back9") return { hole_start: 10, hole_end: 18 };
  return { hole_start: 1, hole_end: 18 };
}

function holeRangeLabel(round: Round): string {
  const s = round.hole_start;
  const e = round.hole_end;
  if (s === null || e === null) return "";
  if (s === 1 && e === 9) return "F9";
  if (s === 10 && e === 18) return "B9";
  if (s === 1 && e === 18) return "18H";
  return `H${s}–${e}`;
}

export default function RoundsPage() {
  const { competitionId: compId } = useCompetition();
  const [rounds, setRounds] = useState<Round[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedRoundId, setSelectedRoundId] = useState<string | null>(null);
  const [pairings, setPairings] = useState<PairingWithPlayers[]>([]);
  const [roundSaved, setRoundSaved] = useState(false);

  // Round creation form
  const [roundName, setRoundName] = useState("");
  const [roundCourseId, setRoundCourseId] = useState<string>("");
  const [holeRange, setHoleRange] = useState<HoleRange>("front9");

  // Schedule generation
  const [selectedSessionIndex, setSelectedSessionIndex] = useState(0);
  const [generating, setGenerating] = useState(false);

  // Manual pairing form
  const [showManualForm, setShowManualForm] = useState(false);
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

  async function loadCourses() {
    if (!compId) return;
    const res = await fetch(`/api/admin/course?competition_id=${compId}`);
    const data = await res.json();
    if (Array.isArray(data)) {
      setCourses(data);
      if (data.length > 0) setRoundCourseId((prev) => prev || data[0].id);
    }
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
    loadCourses();
  }, [compId]);

  useEffect(() => {
    if (selectedRoundId) loadPairings(selectedRoundId);
  }, [selectedRoundId]);

  async function handleAddRound(e: React.FormEvent) {
    e.preventDefault();
    if (!roundName.trim() || !compId) return;
    const { hole_start, hole_end } = holeRangeToValues(holeRange);
    await fetch("/api/admin/rounds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        competition_id: compId,
        name: roundName.trim(),
        format: "pairs_stableford",
        order: rounds.length,
        hole_start,
        hole_end,
        course_id: roundCourseId || null,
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

  async function patchRound(round: Round, changes: Partial<Round>) {
    const updated = { ...round, ...changes };
    setRounds((prev) => prev.map((r) => (r.id === round.id ? updated : r)));
    await fetch("/api/admin/rounds", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: round.id,
        name: updated.name,
        format: updated.format,
        order: updated.order,
        hole_start: updated.hole_start,
        hole_end: updated.hole_end,
        course_id: updated.course_id ?? null,
        tee_time: updated.tee_time ?? null,
      }),
    });
    setRoundSaved(true);
    setTimeout(() => setRoundSaved(false), 2000);
  }

  async function moveRound(round: Round, direction: "up" | "down") {
    // Sort by current order, then normalise to sequential indices so we
    // never rely on existing order values being unique.
    const sorted = [...rounds].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((r) => r.id === round.id);
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;

    // Swap the two entries in the array
    const reordered = [...sorted];
    [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];

    // Assign clean sequential order values (0, 1, 2, …)
    const withNewOrders = reordered.map((r, i) => ({ ...r, order: i }));

    // Optimistic update — replace the whole rounds list
    setRounds(withNewOrders);

    // Persist only the two rounds that moved
    const changed = withNewOrders.filter((r) => r.id === round.id || r.id === sorted[swapIdx].id);
    await Promise.all(
      changed.map((r) =>
        fetch("/api/admin/rounds", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: r.id, name: r.name, format: r.format, order: r.order, hole_start: r.hole_start, hole_end: r.hole_end, course_id: r.course_id ?? null, tee_time: r.tee_time ?? null }),
        })
      )
    );
  }

  async function handleGeneratePairings() {
    if (!selectedRoundId) return;
    const session = SCHEDULE[selectedSessionIndex];
    const firstSegment = session.segments[0];
    setGenerating(true);

    let groupNum = 1;
    for (const match of firstSegment.matches) {
      const allDraws = [...match.team1, ...match.team2];
      const matchPlayers = allDraws
        .map((draw) => players.find((p) => p.draw_number === draw))
        .filter((p): p is Player => p !== undefined);

      if (matchPlayers.length > 0) {
        await fetch("/api/admin/pairings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            round_id: selectedRoundId,
            group_number: groupNum++,
            tee_time: null,
            player_ids: matchPlayers.map((p) => p.id),
          }),
        });
      }
    }

    setGenerating(false);
    loadPairings(selectedRoundId);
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

  function courseName(courseId: string | null) {
    if (!courseId) return null;
    return courses.find((c) => c.id === courseId)?.name ?? null;
  }

  const selectedRound = rounds.find((r) => r.id === selectedRoundId);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Rounds & Pairings</h1>

      {/* Add round form */}
      <form onSubmit={handleAddRound} className="mb-6 bg-gray-50 border border-gray-200 rounded-lg p-4">
        <div className="flex flex-col gap-3">
          <select
            value={roundName}
            onChange={(e) => setRoundName(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900"
          >
            <option value="">Select round…</option>
            {SCHEDULE.map((session) => {
              const exists = rounds.some(
                (r) => r.name.toLowerCase().trim() === session.name.toLowerCase().trim()
              );
              return (
                <option key={session.name} value={session.name} disabled={exists}>
                  {session.name}{exists ? " ✓" : ""}
                </option>
              );
            })}
          </select>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={roundCourseId}
              onChange={(e) => setRoundCourseId(e.target.value)}
              className="flex-1 px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
            >
              {courses.length === 0 ? (
                <option value="">No venues added yet</option>
              ) : (
                <>
                  <option value="">No venue</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </>
              )}
            </select>
            <select
              value={holeRange}
              onChange={(e) => setHoleRange(e.target.value as HoleRange)}
              className="sm:w-44 px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
            >
              <option value="front9">Front 9 (H1–9)</option>
              <option value="back9">Back 9 (H10–18)</option>
              <option value="full18">Full 18</option>
            </select>
            <button
              type="submit"
              className="w-full sm:w-auto px-5 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 active:bg-green-800"
            >
              Add Round
            </button>
          </div>
        </div>
      </form>

      {/* Round selector tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {rounds.map((round) => {
          const label = holeRangeLabel(round);
          const venue = courseName(round.course_id);
          return (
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
                {(label || venue) && (
                  <span className="ml-1.5 text-xs opacity-70">
                    {[venue, label].filter(Boolean).join(" · ")}
                  </span>
                )}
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
          );
        })}
      </div>

      {selectedRound && (
        <div>
          {/* Selected round settings */}
          <div className="mb-5 bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
              <h2 className="font-semibold text-gray-900">{selectedRound.name}</h2>
              <div className="flex items-center gap-2">
                {roundSaved && (
                  <span className="text-xs font-medium text-green-600">Saved ✓</span>
                )}
                {(() => {
                  const sorted = [...rounds].sort((a, b) => a.order - b.order);
                  const idx = sorted.findIndex((r) => r.id === selectedRound.id);
                  return (
                    <div className="flex gap-1">
                      <button
                        onClick={() => moveRound(selectedRound, "up")}
                        disabled={idx === 0}
                        className="p-1.5 rounded text-gray-500 hover:bg-gray-200 active:bg-gray-300 disabled:opacity-30"
                        title="Move up"
                      >
                        ▲
                      </button>
                      <button
                        onClick={() => moveRound(selectedRound, "down")}
                        disabled={idx === sorted.length - 1}
                        className="p-1.5 rounded text-gray-500 hover:bg-gray-200 active:bg-gray-300 disabled:opacity-30"
                        title="Move down"
                      >
                        ▼
                      </button>
                    </div>
                  );
                })()}
              </div>
            </div>
            <div className="p-4 flex flex-col gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Round Name</label>
                <select
                  value={selectedRound.name}
                  onChange={(e) => patchRound(selectedRound, { name: e.target.value })}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-gray-900 text-sm"
                >
                  {SCHEDULE.map((session) => {
                    const takenByOther = rounds.some(
                      (r) =>
                        r.id !== selectedRound.id &&
                        r.name.toLowerCase().trim() === session.name.toLowerCase().trim()
                    );
                    return (
                      <option key={session.name} value={session.name} disabled={takenByOther}>
                        {session.name}{takenByOther ? " ✓" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Venue / Course</label>
                <select
                  value={selectedRound.course_id ?? ""}
                  onChange={(e) =>
                    patchRound(selectedRound, { course_id: e.target.value || null })
                  }
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-gray-900 text-sm"
                >
                  {courses.length === 0 ? (
                    <option value="">No venues added yet — go to Course admin</option>
                  ) : (
                    <>
                      <option value="">No venue</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Holes</label>
                <div className="flex rounded-lg overflow-hidden border border-gray-300">
                  {(["front9", "back9", "full18"] as HoleRange[]).map((range) => {
                    const { hole_start, hole_end } = holeRangeToValues(range);
                    const active =
                      selectedRound.hole_start === hole_start &&
                      selectedRound.hole_end === hole_end;
                    return (
                      <button
                        key={range}
                        type="button"
                        onClick={() => patchRound(selectedRound, holeRangeToValues(range))}
                        className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                          active
                            ? "bg-green-600 text-white"
                            : "bg-white text-gray-700 hover:bg-gray-50 active:bg-gray-100"
                        }`}
                      >
                        {range === "front9" ? "Front 9" : range === "back9" ? "Back 9" : "Full 18"}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">First Tee Time</label>
                <input
                  type="time"
                  value={selectedRound.tee_time ?? ""}
                  onChange={(e) => patchRound(selectedRound, { tee_time: e.target.value || null })}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-gray-900 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Existing pairings */}
          <div className="space-y-3 mb-6">
            {pairings.map((pairing) => (
              <div
                key={pairing.id}
                className="bg-white p-4 rounded-lg shadow-sm flex items-start justify-between gap-3"
              >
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

          {/* Generate from draw schedule */}
          {pairings.length === 0 && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 mb-4">
              <h3 className="font-medium text-indigo-900 mb-3">Generate from Draw Schedule</h3>
              <div className="flex flex-col sm:flex-row gap-3">
                <select
                  value={selectedSessionIndex}
                  onChange={(e) => setSelectedSessionIndex(parseInt(e.target.value))}
                  className="flex-1 px-3 py-3 border border-indigo-300 rounded-lg text-gray-900 bg-white"
                >
                  {SCHEDULE.map((session, i) => (
                    <option key={i} value={i}>
                      {session.name} — {session.venueName}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleGeneratePairings}
                  disabled={generating}
                  className="w-full sm:w-auto px-5 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50"
                >
                  {generating ? "Generating…" : "Generate Groups"}
                </button>
              </div>
              <p className="text-xs text-indigo-700 mt-2">
                Creates 4 groups of 4 from draw numbers. Players without a draw number assigned will be skipped.
              </p>
            </div>
          )}

          {/* Manual pairing form */}
          <div>
            <button
              type="button"
              onClick={() => setShowManualForm(!showManualForm)}
              className="text-sm text-gray-500 underline mb-3"
            >
              {showManualForm ? "Hide manual form" : "Add group manually"}
            </button>

            {showManualForm && (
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
            )}
          </div>
        </div>
      )}
    </div>
  );
}

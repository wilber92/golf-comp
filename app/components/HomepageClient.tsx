"use client";

import { Fragment, useState, useEffect } from "react";
import Link from "next/link";
import { SCHEDULE } from "@/lib/schedule-template";
import { calcAdjustedHandicap } from "@/lib/handicap";
import type { Round, Player, Course } from "@/lib/types";

type RoundData = {
  round: Round;
  f9: number;
  b9: number;
  total: number;
};

export type LeaderboardEntry = {
  player: Player;
  roundData: RoundData[];
  compTotal: number;
};

type PairingRow = {
  id: string;
  round_id: string;
  group_number: number;
  tee_time: string | null;
};

type PairingPlayerRow = {
  pairing_id: string;
  player_id: string;
};

type Props = {
  competitionName: string;
  leaderboard: LeaderboardEntry[];
  rounds: Round[];
  players: Player[];
  courses: Course[];
  pairings: PairingRow[];
  pairingPlayers: PairingPlayerRow[];
  hasDrawNumbers: boolean;
};

export function HomepageClient({
  competitionName,
  leaderboard,
  rounds,
  players,
  courses,
  pairings,
  pairingPlayers,
  hasDrawNumbers,
}: Props) {
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("golf_selected_player");
    if (stored && players.some((p) => p.id === stored)) {
      setSelectedPlayerId(stored);
    }
  }, [players]);

  function togglePlayer(id: string) {
    const next = selectedPlayerId === id ? null : id;
    setSelectedPlayerId(next);
    if (next) {
      localStorage.setItem("golf_selected_player", next);
    } else {
      localStorage.removeItem("golf_selected_player");
    }
  }

  const selectedPlayer = players.find((p) => p.id === selectedPlayerId) ?? null;

  // Build draw → player map for the schedule
  const playerByDraw = new Map<number, Player>();
  for (const p of players) {
    if (p.draw_number != null) playerByDraw.set(p.draw_number, p);
  }

  function courseForVenue(venueName: string) {
    const lower = venueName.toLowerCase();
    return (
      courses.find(
        (c) =>
          c.name.toLowerCase().includes(lower) ||
          lower.includes(c.name.toLowerCase())
      ) ?? null
    );
  }

  function slopeForVenue(venueName: string): number | null {
    return courseForVenue(venueName)?.slope_rating ?? null;
  }

  function roundForSession(sessionName: string): Round | undefined {
    return rounds.find(
      (r) => r.name.toLowerCase().trim() === sessionName.toLowerCase().trim()
    );
  }

  function holeRangeLabel(round: Round): string {
    const s = round.hole_start;
    const e = round.hole_end;
    if (s === null || e === null) return "";
    if (s === 1 && e === 9) return "Front 9";
    if (s === 10 && e === 18) return "Back 9";
    if (s === 1 && e === 18) return "Full 18";
    return `H${s}–${e}`;
  }

  function roundColumns(round: Round): Array<"f9" | "b9" | "tot"> {
    const s = round.hole_start;
    const e = round.hole_end;
    // With only one round, Tot === Comp Total (shown in sticky column) — skip it
    const multiRound = rounds.length > 1;
    if (s === 1 && e === 9) return multiRound ? ["f9", "tot"] : ["f9"];
    if (s === 10 && e === 18) return multiRound ? ["b9", "tot"] : ["b9"];
    return multiRound ? ["f9", "b9", "tot"] : ["f9", "b9"];
  }

  function playerNameById(id: string) {
    return players.find((p) => p.id === id)?.name ?? "Unknown";
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-800 via-emerald-700 to-emerald-600">
      {/* Top bar — admin link only */}
      <div className="flex justify-end px-4 pt-3">
        <Link
          href="/admin"
          className="text-xs text-white/40 hover:text-white/70 transition-colors"
        >
          Admin
        </Link>
      </div>
      <main className="max-w-4xl mx-auto px-4 py-6 space-y-10">
        {/* Header */}
        <div className="text-center pt-2 pb-2">
          <h1 className="text-3xl font-extrabold text-white">{competitionName}</h1>
        </div>

        {/* Page navigation */}
        <div className="flex justify-center -mt-6">
          <div className="inline-flex bg-white/[0.12] border border-white/[0.15] rounded-full p-1">
            <span className="px-5 py-1.5 rounded-full bg-white text-emerald-800 text-sm font-semibold">
              Leaderboard
            </span>
            <Link
              href="/gallery"
              className="px-5 py-1.5 rounded-full text-white/70 hover:text-white text-sm font-medium transition-colors"
            >
              Gallery
            </Link>
          </div>
        </div>

        {/* Player selector */}
        <div className="flex justify-center -mt-4">
          {selectedPlayer ? (
            <div className="flex items-center gap-2 bg-amber-400/[0.18] border border-amber-400/40 rounded-full px-4 py-1.5">
              <span className="text-amber-300 text-sm font-medium">
                Following: {selectedPlayer.name}
              </span>
              <button
                onClick={() => togglePlayer(selectedPlayer.id)}
                className="text-amber-400/60 hover:text-amber-300 transition-colors text-base leading-none ml-0.5"
                aria-label="Clear selection"
              >
                ×
              </button>
            </div>
          ) : (
            <p className="text-white/35 text-xs">Tap your name to follow yourself</p>
          )}
        </div>

        {/* Leaderboard */}
        <section>
          <h2 className="text-sm font-bold uppercase tracking-wider text-white/70 mb-3">
            Leaderboard
          </h2>
          <div className="overflow-x-auto rounded-xl bg-white/[0.12] border border-white/[0.15]">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-white/40">
                  <th className="py-3 px-2 w-7">#</th>
                  <th className="py-3 px-1.5 text-center w-9">Draw</th>
                  <th className="py-3 px-2">Player</th>
                  <th className="py-3 px-1.5 text-center">HC</th>
                  {rounds.map((r) => {
                    const cols = roundColumns(r);
                    return (
                      <th
                        key={r.id}
                        className="py-3 px-1.5 text-center"
                        colSpan={cols.length}
                      >
                        {r.name}
                      </th>
                    );
                  })}
                  <th className="py-3 px-2 text-center font-bold sticky right-0 bg-emerald-900 border-l border-white/[0.12]">Total</th>
                </tr>
                <tr className="text-xs text-white/40">
                  <th></th>
                  <th></th>
                  <th></th>
                  <th></th>
                  {rounds.map((r) => {
                    const cols = roundColumns(r);
                    return (
                      <Fragment key={r.id}>
                        {cols.includes("f9") && (
                          <th className="py-1 px-1.5 text-center">F9</th>
                        )}
                        {cols.includes("b9") && (
                          <th className="py-1 px-1.5 text-center">B9</th>
                        )}
                        {cols.includes("tot") && (
                          <th className="py-1 px-1.5 text-center">Tot</th>
                        )}
                      </Fragment>
                    );
                  })}
                  <th className="sticky right-0 bg-emerald-900"></th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((entry, i) => {
                  const isFirst = i === 0;
                  const isSelected = entry.player.id === selectedPlayerId;
                  return (
                    <tr
                      key={entry.player.id}
                      onClick={() => togglePlayer(entry.player.id)}
                      className={`border-t border-white/[0.08] cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-amber-400/[0.14]"
                          : isFirst
                          ? "bg-white/[0.08] hover:bg-white/[0.11]"
                          : "hover:bg-white/[0.05]"
                      }`}
                    >
                      <td
                        className={`py-2 px-2 ${
                          isSelected
                            ? "text-amber-300 font-extrabold"
                            : isFirst
                            ? "text-amber-400 font-extrabold"
                            : "text-white/45"
                        }`}
                      >
                        {i + 1}
                      </td>
                      <td className="py-2 px-1.5 text-center text-white/60 font-medium">
                        {entry.player.draw_number ?? "–"}
                      </td>
                      <td
                        className={`py-2 px-2 whitespace-nowrap font-medium ${
                          isSelected ? "text-amber-200" : "text-white/85"
                        }`}
                      >
                        {entry.player.name}
                      </td>
                      <td className="py-2 px-1.5 text-center text-white/50 text-sm">
                        {entry.player.handicap}
                      </td>
                      {entry.roundData.map((rd) => {
                        const cols = roundColumns(rd.round);
                        return (
                          <Fragment key={rd.round.id}>
                            {cols.includes("f9") && (
                              <td className="py-2 px-1.5 text-center text-white/50">
                                {rd.f9 || "–"}
                              </td>
                            )}
                            {cols.includes("b9") && (
                              <td className="py-2 px-1.5 text-center text-white/50">
                                {rd.b9 || "–"}
                              </td>
                            )}
                            {cols.includes("tot") && (
                              <td
                                className={`py-2 px-1.5 text-center font-bold ${
                                  isSelected ? "text-amber-200" : "text-white/85"
                                }`}
                              >
                                {rd.total || "–"}
                              </td>
                            )}
                          </Fragment>
                        );
                      })}
                      <td
                        className={`py-2 px-2 text-center font-extrabold sticky right-0 border-l border-white/[0.08] bg-emerald-900 ${
                          isSelected
                            ? "text-amber-200"
                            : isFirst
                            ? "text-white"
                            : "text-white/85"
                        }`}
                      >
                        {entry.compTotal || "–"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Pairing Schedule */}
        {hasDrawNumbers && (
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white/70 mb-1">
              Pairing Schedule
            </h2>
            <p className="text-xs text-white/45 mb-5">
              Adjusted HCs shown in brackets — 85% of handicap (pairs) / 95% (singles),
              with slope and (course rating − par) applied where set.
              * = slope, course rating, or par missing for that venue.
            </p>

            <div className="space-y-8">
              {SCHEDULE.map((session) => {
                const matchedRound = roundForSession(session.name);
                const matchedCourse = matchedRound?.course_id
                  ? courses.find((c) => c.id === matchedRound.course_id)
                  : null;
                const fallbackCourse = courseForVenue(session.venueName);
                const slope =
                  matchedCourse?.slope_rating ?? fallbackCourse?.slope_rating ?? null;
                const courseRating =
                  matchedCourse?.course_rating ?? fallbackCourse?.course_rating ?? null;
                const par = matchedCourse?.par ?? fallbackCourse?.par ?? null;
                const hasCompleteHandicapInputs =
                  slope != null && courseRating != null && par != null;
                const venueDisplay = matchedCourse?.name ?? session.venueName;
                const holesDisplay = matchedRound ? holeRangeLabel(matchedRound) : null;

                const isFrontNineOnly =
                  matchedRound != null &&
                  matchedRound.hole_end != null &&
                  matchedRound.hole_end <= 9;
                const visibleSegments = isFrontNineOnly
                  ? session.segments.filter((s) => !s.isSingles)
                  : session.segments;
                const pairsSegments = visibleSegments.filter((s) => !s.isSingles);
                const singlesSegment = visibleSegments.find((s) => s.isSingles);

                // Does the selected player appear anywhere in this session?
                const selectedDraw = selectedPlayer?.draw_number ?? null;
                const playerInSession =
                  selectedDraw != null &&
                  session.segments.some(
                    (seg) =>
                      seg.matches.some(
                        (m) =>
                          m.team1.includes(selectedDraw) ||
                          m.team2.includes(selectedDraw)
                      )
                  );

                function playerChip(draw: number, player: Player | undefined) {
                  const isSelected = player?.id === selectedPlayerId;
                  if (!player) {
                    return (
                      <span className="text-white/30 italic text-sm">
                        Draw {draw} (TBA)
                      </span>
                    );
                  }
                  const adjHC = calcAdjustedHandicap(
                    player.handicap,
                    session.format,
                    slope,
                    courseRating,
                    par
                  );
                  const slopeNote = !hasCompleteHandicapInputs ? "*" : "";
                  return (
                    <span className="flex items-baseline gap-1.5">
                      <span
                        className={`font-medium text-sm ${
                          isSelected ? "text-amber-300" : "text-white/85"
                        }`}
                      >
                        {player.name}
                      </span>
                      <span
                        className={`text-xs ${
                          isSelected ? "text-amber-400/60" : "text-white/40"
                        }`}
                      >
                        [{adjHC}
                        {slopeNote}]
                      </span>
                    </span>
                  );
                }

                // Unified grid: group-label col + one col per pairs segment + optional singles col
                const gridCols = [
                  "auto",
                  ...pairsSegments.map(() => "1fr"),
                  ...(singlesSegment ? ["minmax(9rem,auto)"] : []),
                ].join(" ");

                return (
                  <div key={session.name}>
                    {/* Session header */}
                    <div className="flex items-baseline gap-3 mb-3">
                      <h3
                        className={`text-base font-bold ${
                          playerInSession ? "text-amber-300" : "text-white"
                        }`}
                      >
                        {session.name}
                      </h3>
                      <span className="text-sm text-white/50">
                        {matchedRound?.tee_time && `${matchedRound.tee_time} · `}
                        {venueDisplay}
                        {holesDisplay && ` · ${holesDisplay}`}
                        {slope != null ? ` · Slope ${slope}` : " · slope TBC"}
                        {courseRating != null && par != null && ` · CR ${courseRating}/Par ${par}`}
                      </span>
                    </div>

                    <div
                      className={`bg-white/[0.10] border rounded-xl overflow-x-auto ${
                        playerInSession
                          ? "border-amber-400/30"
                          : "border-white/[0.12]"
                      }`}
                    >
                      <div className="grid" style={{ gridTemplateColumns: gridCols }}>
                        {/* Header row */}
                        <div className="px-4 py-2 bg-white/[0.07] border-b border-white/[0.10]" />
                        {pairsSegments.map((seg) => (
                          <div
                            key={seg.holeStart}
                            className="px-3 py-2 bg-white/[0.07] border-b border-white/[0.10] border-l border-white/[0.10]"
                          >
                            <span className="text-xs font-semibold uppercase tracking-wider text-white/60">
                              Holes {seg.holeStart}–{seg.holeEnd}
                            </span>
                          </div>
                        ))}
                        {singlesSegment && (
                          <div className="px-3 py-2 bg-white/[0.07] border-b border-white/[0.10] border-l border-white/[0.10]">
                            <span className="text-xs font-semibold uppercase tracking-wider text-white/60">
                              Holes {singlesSegment.holeStart}–{singlesSegment.holeEnd} · Singles
                            </span>
                          </div>
                        )}

                        {/* Group rows */}
                        {[0, 1, 2, 3].map((groupIdx) => {
                          // Collect the 4 draw numbers for this group (for the singles column)
                          const groupDraws: number[] = [];
                          for (const seg of pairsSegments) {
                            const m = seg.matches[groupIdx];
                            if (m) {
                              for (const d of [...m.team1, ...m.team2]) {
                                if (!groupDraws.includes(d)) groupDraws.push(d);
                              }
                            }
                          }
                          const singlesHasSelected =
                            selectedDraw != null && groupDraws.includes(selectedDraw);

                          return (
                            <Fragment key={groupIdx}>
                              {/* Group label */}
                              <div className="px-3 py-3 flex items-center bg-white/[0.05] border-t border-white/[0.08]">
                                <span className="text-xs font-semibold text-white/50 uppercase tracking-wider whitespace-nowrap">
                                  Group {groupIdx + 1}
                                </span>
                              </div>

                              {/* Pairs match cells */}
                              {pairsSegments.map((seg) => {
                                const match = seg.matches[groupIdx];
                                if (!match)
                                  return (
                                    <div
                                      key={seg.holeStart}
                                      className="border-t border-white/[0.08] border-l border-white/[0.08]"
                                    />
                                  );
                                const p1 = playerByDraw.get(match.team1[0]);
                                const p2 = playerByDraw.get(match.team1[1]);
                                const p3 = playerByDraw.get(match.team2[0]);
                                const p4 = playerByDraw.get(match.team2[1]);

                                const matchHasSelected =
                                  selectedDraw != null &&
                                  (match.team1.includes(selectedDraw) ||
                                    match.team2.includes(selectedDraw));

                                return (
                                  <div
                                    key={seg.holeStart}
                                    className={`px-3 py-2.5 flex flex-col gap-1 border-t border-white/[0.08] border-l border-white/[0.08] ${
                                      matchHasSelected ? "bg-amber-400/[0.08]" : ""
                                    }`}
                                  >
                                    <div className="flex flex-col gap-0.5">
                                      {playerChip(match.team1[0], p1)}
                                      {playerChip(match.team1[1], p2)}
                                    </div>
                                    <div className="text-white/30 text-xs font-bold">
                                      vs
                                    </div>
                                    <div className="flex flex-col gap-0.5">
                                      {playerChip(match.team2[0], p3)}
                                      {playerChip(match.team2[1], p4)}
                                    </div>
                                  </div>
                                );
                              })}

                              {/* Singles cell — shows each player's 95% adjusted HC */}
                              {singlesSegment && (
                                <div
                                  className={`px-3 py-2.5 flex flex-col gap-0.5 border-t border-white/[0.08] border-l border-white/[0.08] ${
                                    singlesHasSelected
                                      ? "bg-amber-400/[0.08]"
                                      : "bg-white/[0.03]"
                                  }`}
                                >
                                  {groupDraws.map((draw) => {
                                    const player = playerByDraw.get(draw);
                                    if (!player)
                                      return (
                                        <span
                                          key={draw}
                                          className="text-white/30 italic text-xs"
                                        >
                                          Draw {draw}
                                        </span>
                                      );
                                    const adjHC = calcAdjustedHandicap(
                                      player.handicap,
                                      "singles",
                                      slope,
                                      courseRating,
                                      par
                                    );
                                    const slopeNote = !hasCompleteHandicapInputs ? "*" : "";
                                    const isSelected = player.id === selectedPlayerId;
                                    return (
                                      <span
                                        key={draw}
                                        className="flex items-baseline gap-1.5"
                                      >
                                        <span
                                          className={`font-medium text-sm ${
                                            isSelected
                                              ? "text-amber-300"
                                              : "text-white/85"
                                          }`}
                                        >
                                          {player.name}
                                        </span>
                                        <span
                                          className={`text-xs ${
                                            isSelected
                                              ? "text-amber-400/60"
                                              : "text-white/40"
                                          }`}
                                        >
                                          [{adjHC}
                                          {slopeNote}]
                                        </span>
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            </Fragment>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Manual pairings */}
        {rounds.some((r) => pairings.some((p) => p.round_id === r.id)) && (
          <section className="space-y-6">
            {rounds.map((round) => {
              const roundPairings = pairings.filter((p) => p.round_id === round.id);
              if (roundPairings.length === 0) return null;
              return (
                <div key={round.id}>
                  <div className="flex items-baseline gap-2 mb-3">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-white/70">
                      {round.name}
                    </h2>
                    {(() => {
                      const course = courses.find((c) => c.id === round.course_id);
                      const holes = holeRangeLabel(round);
                      const parts = [round.tee_time, course?.name, holes].filter(
                        Boolean
                      );
                      return parts.length > 0 ? (
                        <span className="text-sm text-white/45">{parts.join(" · ")}</span>
                      ) : null;
                    })()}
                  </div>
                  <div className="space-y-2">
                    {roundPairings.map((pairing) => {
                      const pids = pairingPlayers
                        .filter((pp) => pp.pairing_id === pairing.id)
                        .map((pp) => pp.player_id);
                      const groupHasSelected =
                        selectedPlayerId != null && pids.includes(selectedPlayerId);
                      return (
                        <div
                          key={pairing.id}
                          className={`border rounded-xl px-4 py-3 ${
                            groupHasSelected
                              ? "bg-amber-400/[0.12] border-amber-400/30"
                              : "bg-white/[0.12] border-white/[0.15]"
                          }`}
                        >
                          <div className="text-xs text-white/40 mb-1">
                            Group {pairing.group_number}
                            {pairing.tee_time && (
                              <span className="ml-2">{pairing.tee_time}</span>
                            )}
                          </div>
                          <div className="font-medium">
                            {pids.map((id, idx) => (
                              <span
                                key={id}
                                className={
                                  id === selectedPlayerId
                                    ? "text-amber-300"
                                    : "text-white/85"
                                }
                              >
                                {idx > 0 && (
                                  <span className="text-white/85">, </span>
                                )}
                                {playerNameById(id)}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}

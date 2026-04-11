import { Fragment } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase-server";
import { front9, back9, roundTotal } from "@/lib/scoring";
import { SCHEDULE } from "@/lib/schedule-template";
import { calcAdjustedHandicap } from "@/lib/handicap";
import type { Round, Player, Score, Course } from "@/lib/types";

export const dynamic = "force-dynamic";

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

async function getData() {
  const supabase = getSupabase();

  const { data: competition } = await supabase
    .from("competitions")
    .select("*")
    .eq("status", "active")
    .maybeSingle();

  if (!competition) {
    return { competition: null, courses: [], players: [], rounds: [], pairings: [], pairingPlayers: [], scores: [] };
  }

  const [
    { data: courses },
    { data: players },
    { data: rounds },
    { data: scores },
  ] = await Promise.all([
    supabase.from("course").select("*").eq("competition_id", competition.id).order("name"),
    supabase.from("players").select("*").eq("competition_id", competition.id).order("name"),
    supabase.from("rounds").select("*").eq("competition_id", competition.id).order("order"),
    supabase.from("scores").select("*").order("hole_number"),
  ]);

  const playerIds = (players || []).map((p: Player) => p.id);
  const roundIds = (rounds || []).map((r: Round) => r.id);
  const filteredScores = (scores || []).filter(
    (s: Score) => playerIds.includes(s.player_id) && roundIds.includes(s.round_id)
  );

  let allPairings: PairingRow[] = [];
  let allPairingPlayers: PairingPlayerRow[] = [];
  if (roundIds.length > 0) {
    const { data: pairings } = await supabase
      .from("pairings")
      .select("*")
      .in("round_id", roundIds)
      .order("group_number");
    allPairings = (pairings || []) as PairingRow[];

    if (allPairings.length > 0) {
      const pairingIds = allPairings.map((p) => p.id);
      const { data: pp } = await supabase
        .from("pairing_players")
        .select("*")
        .in("pairing_id", pairingIds);
      allPairingPlayers = (pp || []) as PairingPlayerRow[];
    }
  }

  return {
    competition,
    courses: (courses || []) as Course[],
    players: (players || []) as Player[],
    rounds: (rounds || []) as Round[],
    pairings: allPairings,
    pairingPlayers: allPairingPlayers,
    scores: filteredScores as Score[],
  };
}

export default async function HomePage() {
  const { competition, courses, players, rounds, pairings, pairingPlayers, scores } = await getData();

  if (!competition) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-800 via-emerald-700 to-emerald-600 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">No Active Competition</h1>
          <p className="text-white/60 mt-2">Check back soon.</p>
        </div>
      </div>
    );
  }

  function playerName(id: string) {
    return players.find((p) => p.id === id)?.name ?? "Unknown";
  }

  // Build a draw-number → player map for the schedule
  const playerByDraw = new Map<number, Player>();
  for (const p of players) {
    if (p.draw_number != null) playerByDraw.set(p.draw_number, p);
  }

  // Find slope rating for a venue name (case-insensitive partial match)
  function slopeForVenue(venueName: string): number | null {
    const lower = venueName.toLowerCase();
    const match = courses.find((c) => c.name.toLowerCase().includes(lower) || lower.includes(c.name.toLowerCase()));
    return match?.slope_rating ?? null;
  }

  // Find the round that corresponds to a schedule session (matched by name)
  function roundForSession(sessionName: string): Round | undefined {
    return rounds.find((r) => r.name.toLowerCase().trim() === sessionName.toLowerCase().trim());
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

  /** Which score columns to show for a round in the leaderboard */
  function roundColumns(round: Round): Array<"f9" | "b9" | "tot"> {
    const s = round.hole_start;
    const e = round.hole_end;
    if (s === 1 && e === 9) return ["f9", "tot"];
    if (s === 10 && e === 18) return ["b9", "tot"];
    return ["f9", "b9", "tot"];
  }

  // Check if schedule is usable (at least some players have draw numbers)
  const hasDrawNumbers = players.some((p) => p.draw_number != null);

  const leaderboard = players.map((player) => {
    const playerScores = scores.filter((s) => s.player_id === player.id);
    const roundData = rounds.map((round) => {
      const rs = playerScores.filter((s) => s.round_id === round.id);
      return { round, f9: front9(rs), b9: back9(rs), total: roundTotal(rs) };
    });
    const compTotal = roundData.reduce((sum, r) => sum + r.total, 0);
    return { player, roundData, compTotal };
  });

  leaderboard.sort((a, b) => b.compTotal - a.compTotal);

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-800 via-emerald-700 to-emerald-600">
      <div className="flex justify-end px-4 pt-3">
        <Link href="/admin" className="text-xs text-white/40 hover:text-white/70 transition-colors">
          Admin
        </Link>
      </div>
      <main className="max-w-4xl mx-auto px-4 py-6 space-y-10">
        {/* Header */}
        <div className="text-center pt-2 pb-2">
          <h1 className="text-3xl font-extrabold text-white">
            {competition.name}
          </h1>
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
                  <th className="py-3 px-3">#</th>
                  <th className="py-3 px-2 text-center">Draw</th>
                  <th className="py-3 px-3">Player</th>
                  <th className="py-3 px-2 text-center">HC</th>
                  {rounds.map((r) => {
                    const cols = roundColumns(r);
                    return (
                      <th key={r.id} className="py-3 px-2 text-center" colSpan={cols.length}>
                        {r.name}
                      </th>
                    );
                  })}
                  <th className="py-3 px-3 text-center font-bold">Total</th>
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
                        {cols.includes("f9") && <th className="py-1 px-2 text-center">F9</th>}
                        {cols.includes("b9") && <th className="py-1 px-2 text-center">B9</th>}
                        {cols.includes("tot") && <th className="py-1 px-2 text-center">Tot</th>}
                      </Fragment>
                    );
                  })}
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((entry, i) => {
                  const isFirst = i === 0;
                  return (
                    <tr
                      key={entry.player.id}
                      className={`border-t border-white/[0.08] ${isFirst ? "bg-white/[0.08] rounded-md" : ""}`}
                    >
                      <td className={`py-2 px-3 ${isFirst ? "text-amber-400 font-extrabold" : "text-white/45"}`}>
                        {i + 1}
                      </td>
                      <td className="py-2 px-2 text-center text-white/60 font-medium">
                        {entry.player.draw_number ?? "–"}
                      </td>
                      <td className="py-2 px-3 text-white/85 whitespace-nowrap">
                        {entry.player.name}
                      </td>
                      <td className="py-2 px-2 text-center text-white/50 text-sm">
                        {entry.player.handicap}
                      </td>
                      {entry.roundData.map((rd) => {
                        const cols = roundColumns(rd.round);
                        return (
                          <Fragment key={rd.round.id}>
                            {cols.includes("f9") && <td className="py-2 px-2 text-center text-white/50">{rd.f9 || "–"}</td>}
                            {cols.includes("b9") && <td className="py-2 px-2 text-center text-white/50">{rd.b9 || "–"}</td>}
                            {cols.includes("tot") && <td className="py-2 px-2 text-center text-white/85 font-bold">{rd.total || "–"}</td>}
                          </Fragment>
                        );
                      })}
                      <td className={`py-2 px-3 text-center font-extrabold ${isFirst ? "text-white" : "text-white/85"}`}>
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
              Adjusted HCs shown in brackets — 85% of handicap (pairs) / 95% (singles)
              {courses.some((c) => c.slope_rating) ? " with slope applied" : " (slope not yet set)"}
              . * = no slope rating set for that venue.
            </p>

            <div className="space-y-8">
              {SCHEDULE.map((session) => {
                const matchedRound = roundForSession(session.name);
                const matchedCourse = matchedRound?.course_id
                  ? courses.find((c) => c.id === matchedRound.course_id)
                  : null;
                const slope = matchedCourse?.slope_rating ?? slopeForVenue(session.venueName);
                const hasSlope = slope != null;
                const venueDisplay = matchedCourse?.name ?? session.venueName;
                const holesDisplay = matchedRound ? holeRangeLabel(matchedRound) : null;

                // Hide the back-9 singles segment when the matched round is front-9 only
                const isFrontNineOnly =
                  matchedRound != null &&
                  matchedRound.hole_end != null &&
                  matchedRound.hole_end <= 9;
                const visibleSegments = isFrontNineOnly
                  ? session.segments.filter((s) => !s.isSingles)
                  : session.segments;
                const pairsSegments = visibleSegments.filter((s) => !s.isSingles);
                const singlesSegment = visibleSegments.find((s) => s.isSingles);

                function playerChip(draw: number, player: Player | undefined) {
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
                    slope
                  );
                  const slopeNote = !hasSlope ? "*" : "";
                  return (
                    <span className="flex items-baseline gap-1.5">
                      <span className="text-white/85 font-medium text-sm">
                        {player.name}
                      </span>
                      <span className="text-white/40 text-xs">
                        [{adjHC}{slopeNote}]
                      </span>
                    </span>
                  );
                }

                const gridCols = `auto ${pairsSegments.map(() => "1fr").join(" ")}`;

                return (
                  <div key={session.name}>
                    {/* Session header */}
                    <div className="flex items-baseline gap-3 mb-3">
                      <h3 className="text-base font-bold text-white">{session.name}</h3>
                      <span className="text-sm text-white/50">
                        {matchedRound?.tee_time && `${matchedRound.tee_time} · `}
                        {venueDisplay}
                        {holesDisplay && ` · ${holesDisplay}`}
                        {hasSlope ? ` · Slope ${slope}` : " · slope TBC"}
                      </span>
                    </div>

                    <div className="bg-white/[0.10] border border-white/[0.12] rounded-xl overflow-hidden flex">
                      {/* Main grid: group labels + pairs segment columns */}
                      <div className="flex-1 grid" style={{ gridTemplateColumns: gridCols }}>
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

                        {/* Group rows */}
                        {[0, 1, 2, 3].map((groupIdx) => (
                          <Fragment key={groupIdx}>
                            {/* Group label */}
                            <div className="px-3 py-3 flex items-center bg-white/[0.05] border-t border-white/[0.08]">
                              <span className="text-xs font-semibold text-white/50 uppercase tracking-wider whitespace-nowrap">
                                Group {groupIdx + 1}
                              </span>
                            </div>

                            {/* Match cells */}
                            {pairsSegments.map((seg) => {
                              const match = seg.matches[groupIdx];
                              if (!match) return (
                                <div
                                  key={seg.holeStart}
                                  className="border-t border-white/[0.08] border-l border-white/[0.08]"
                                />
                              );
                              const p1 = playerByDraw.get(match.team1[0]);
                              const p2 = playerByDraw.get(match.team1[1]);
                              const p3 = playerByDraw.get(match.team2[0]);
                              const p4 = playerByDraw.get(match.team2[1]);
                              return (
                                <div
                                  key={seg.holeStart}
                                  className="px-3 py-2.5 flex flex-col gap-1 border-t border-white/[0.08] border-l border-white/[0.08]"
                                >
                                  <div className="flex flex-col gap-0.5">
                                    {playerChip(match.team1[0], p1)}
                                    {playerChip(match.team1[1], p2)}
                                  </div>
                                  <div className="text-white/30 text-xs font-bold">vs</div>
                                  <div className="flex flex-col gap-0.5">
                                    {playerChip(match.team2[0], p3)}
                                    {playerChip(match.team2[1], p4)}
                                  </div>
                                </div>
                              );
                            })}
                          </Fragment>
                        ))}
                      </div>

                      {/* Singles panel — one column spanning all group rows */}
                      {singlesSegment && (
                        <div className="border-l border-white/[0.08] flex flex-col w-28 shrink-0">
                          <div className="px-3 py-2 bg-white/[0.07] border-b border-white/[0.10]">
                            <span className="text-xs font-semibold uppercase tracking-wider text-white/60">
                              Holes {singlesSegment.holeStart}–{singlesSegment.holeEnd}
                            </span>
                          </div>
                          <div className="flex-1 flex items-center justify-center px-3 py-4">
                            <span className="text-sm font-semibold text-white/40 uppercase tracking-wider">
                              Singles
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Manual pairings (rounds with manually-entered groups) */}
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
                      const parts = [round.tee_time, course?.name, holes].filter(Boolean);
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
                      return (
                        <div
                          key={pairing.id}
                          className="bg-white/[0.12] border border-white/[0.15] rounded-xl px-4 py-3"
                        >
                          <div className="text-xs text-white/40 mb-1">
                            Group {pairing.group_number}
                            {pairing.tee_time && <span className="ml-2">{pairing.tee_time}</span>}
                          </div>
                          <div className="text-white/85 font-medium">
                            {pids.map((id) => playerName(id)).join(", ")}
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

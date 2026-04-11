import { Fragment } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase-server";
import { front9, back9, roundTotal } from "@/lib/scoring";
import type { Round, Player, Score, Competition } from "@/lib/types";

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

  // Find the active competition
  const { data: competition } = await supabase
    .from("competitions")
    .select("*")
    .eq("status", "active")
    .maybeSingle();

  if (!competition) {
    return { competition: null, course: null, players: [], rounds: [], pairings: [], pairingPlayers: [], scores: [] };
  }

  const { data: course } = await supabase
    .from("course")
    .select("*")
    .eq("competition_id", competition.id)
    .maybeSingle();

  const [
    { data: players },
    { data: rounds },
    { data: scores },
  ] = await Promise.all([
    supabase.from("players").select("*").eq("competition_id", competition.id).order("name"),
    supabase.from("rounds").select("*").eq("competition_id", competition.id).order("order"),
    supabase.from("scores").select("*").order("hole_number"),
  ]);

  // Filter scores to only include players/rounds from this competition
  const playerIds = (players || []).map((p: Player) => p.id);
  const roundIds = (rounds || []).map((r: Round) => r.id);
  const filteredScores = (scores || []).filter(
    (s: Score) => playerIds.includes(s.player_id) && roundIds.includes(s.round_id)
  );

  // Get pairings for these rounds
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
    course,
    players: (players || []) as Player[],
    rounds: (rounds || []) as Round[],
    pairings: allPairings,
    pairingPlayers: allPairingPlayers,
    scores: filteredScores as Score[],
  };
}

export default async function HomePage() {
  const { competition, course, players, rounds, pairings, pairingPlayers, scores } = await getData();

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
                  {rounds.map((r) => (
                    <th key={r.id} className="py-3 px-2 text-center" colSpan={3}>
                      {r.name}
                    </th>
                  ))}
                  <th className="py-3 px-3 text-center font-bold">Total</th>
                </tr>
                <tr className="text-xs text-white/40">
                  <th></th>
                  <th></th>
                  <th></th>
                  <th></th>
                  {rounds.map((r) => (
                    <Fragment key={r.id}>
                      <th className="py-1 px-2 text-center">F9</th>
                      <th className="py-1 px-2 text-center">B9</th>
                      <th className="py-1 px-2 text-center">Tot</th>
                    </Fragment>
                  ))}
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
                      {entry.roundData.map((rd) => (
                        <Fragment key={rd.round.id}>
                          <td className="py-2 px-2 text-center text-white/50">{rd.f9 || "–"}</td>
                          <td className="py-2 px-2 text-center text-white/50">{rd.b9 || "–"}</td>
                          <td className="py-2 px-2 text-center text-white/85 font-bold">{rd.total || "–"}</td>
                        </Fragment>
                      ))}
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

        {/* Pairings */}
        <section className="space-y-6">
          {rounds.map((round) => {
            const roundPairings = pairings.filter((p) => p.round_id === round.id);
            if (roundPairings.length === 0) return null;
            return (
              <div key={round.id}>
                <h2 className="text-sm font-bold uppercase tracking-wider text-white/70 mb-3">
                  {round.name}
                </h2>
                <div className="space-y-2">
                  {roundPairings.map((pairing) => {
                    const playerIds = pairingPlayers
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
                          {playerIds.map((id) => playerName(id)).join(", ")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>

      </main>
    </div>
  );
}

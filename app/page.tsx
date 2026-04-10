import { Fragment } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase-server";
import { front9, back9, roundTotal } from "@/lib/scoring";
import type { Round, Player, Score } from "@/lib/types";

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

  const [
    { data: course },
    { data: players },
    { data: rounds },
    { data: pairings },
    { data: pairingPlayers },
    { data: scores },
  ] = await Promise.all([
    supabase.from("course").select("*").single(),
    supabase.from("players").select("*").order("name"),
    supabase.from("rounds").select("*").order("order"),
    supabase.from("pairings").select("*").order("group_number"),
    supabase.from("pairing_players").select("*"),
    supabase.from("scores").select("*").order("hole_number"),
  ]);

  return {
    course,
    players: (players || []) as Player[],
    rounds: (rounds || []) as Round[],
    pairings: (pairings || []) as PairingRow[],
    pairingPlayers: (pairingPlayers || []) as PairingPlayerRow[],
    scores: (scores || []) as Score[],
  };
}

export default async function HomePage() {
  const { course, players, rounds, pairings, pairingPlayers, scores } = await getData();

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
      <main className="max-w-4xl mx-auto px-4 py-10 space-y-10">
        {/* Header */}
        <div className="text-center pt-2 pb-2 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-white/55">
            Annual Invitational
          </p>
          <h1 className="text-3xl font-extrabold text-white">
            {course?.name || "Golf Comp"}
          </h1>
          <p className="text-sm text-white/55">{course?.name || ""}</p>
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
                  <th className="py-3 px-3">Player</th>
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
                      <td className="py-2 px-3 text-white/85 whitespace-nowrap">
                        {entry.player.name}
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

        {/* Admin link */}
        <footer className="text-center pb-6">
          <Link href="/admin" className="text-xs text-white/30 hover:text-white/60 transition-colors">
            Admin
          </Link>
        </footer>
      </main>
    </div>
  );
}

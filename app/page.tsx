import { Fragment } from "react";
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
    <div className="min-h-screen bg-gray-50">
      <header className="bg-green-700 text-white px-4 py-6 text-center">
        <h1 className="text-2xl font-bold">{course?.name || "Golf Comp"}</h1>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-8">
        {/* Pairings */}
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Pairings</h2>
          {rounds.map((round) => {
            const roundPairings = pairings.filter((p) => p.round_id === round.id);
            if (roundPairings.length === 0) return null;
            return (
              <div key={round.id} className="mb-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">{round.name}</h3>
                <div className="space-y-2">
                  {roundPairings.map((pairing) => {
                    const playerIds = pairingPlayers
                      .filter((pp) => pp.pairing_id === pairing.id)
                      .map((pp) => pp.player_id);
                    return (
                      <div key={pairing.id} className="bg-white p-3 rounded-lg shadow-sm">
                        <div className="text-sm text-gray-500">
                          Group {pairing.group_number}
                          {pairing.tee_time && <span className="ml-2">{pairing.tee_time}</span>}
                        </div>
                        <div className="font-medium text-gray-900">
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

        {/* Leaderboard */}
        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Leaderboard</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm bg-white rounded-lg shadow-sm">
              <thead>
                <tr className="text-left text-gray-600 border-b">
                  <th className="py-3 px-3">#</th>
                  <th className="py-3 px-3">Player</th>
                  {rounds.map((r) => (
                    <th key={r.id} className="py-3 px-2 text-center" colSpan={3}>
                      {r.name}
                    </th>
                  ))}
                  <th className="py-3 px-3 text-center font-bold">Total</th>
                </tr>
                <tr className="text-xs text-gray-400 border-b">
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
                {leaderboard.map((entry, i) => (
                  <tr key={entry.player.id} className="border-b last:border-0">
                    <td className="py-2 px-3 text-gray-500">{i + 1}</td>
                    <td className="py-2 px-3 font-medium text-gray-900 whitespace-nowrap">
                      {entry.player.name}
                    </td>
                    {entry.roundData.map((rd) => (
                      <Fragment key={rd.round.id}>
                        <td className="py-2 px-2 text-center text-gray-600">{rd.f9 || "–"}</td>
                        <td className="py-2 px-2 text-center text-gray-600">{rd.b9 || "–"}</td>
                        <td className="py-2 px-2 text-center font-medium text-gray-900">{rd.total || "–"}</td>
                      </Fragment>
                    ))}
                    <td className="py-2 px-3 text-center font-bold text-green-700">
                      {entry.compTotal || "–"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

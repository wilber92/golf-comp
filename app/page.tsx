import { getSupabase } from "@/lib/supabase-server";
import { front9, back9, roundTotal } from "@/lib/scoring";
import { HomepageClient } from "@/app/components/HomepageClient";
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
  // Only show scores for rounds the admin has explicitly published
  const publishedRoundIds = new Set(
    (rounds || []).filter((r: Round) => r.scores_published).map((r: Round) => r.id)
  );
  const filteredScores = (scores || []).filter(
    (s: Score) => playerIds.includes(s.player_id) && publishedRoundIds.has(s.round_id)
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

  const hasDrawNumbers = players.some((p) => p.draw_number != null);

  return (
    <HomepageClient
      competitionName={competition.name}
      leaderboard={leaderboard}
      rounds={rounds}
      players={players}
      courses={courses}
      pairings={pairings}
      pairingPlayers={pairingPlayers}
      hasDrawNumbers={hasDrawNumbers}
    />
  );
}

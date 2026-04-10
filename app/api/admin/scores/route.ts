import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const roundId = request.nextUrl.searchParams.get("round_id");
  const playerId = request.nextUrl.searchParams.get("player_id");

  let query = supabase.from("scores").select("*").order("hole_number");
  if (roundId) query = query.eq("round_id", roundId);
  if (playerId) query = query.eq("player_id", playerId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { round_id, player_id, scores } = await request.json();

  const rows = scores.map((s: { hole_number: number; stableford_points: number }) => ({
    round_id,
    player_id,
    hole_number: s.hole_number,
    stableford_points: s.stableford_points,
  }));

  const { data, error } = await supabase
    .from("scores")
    .upsert(rows, { onConflict: "round_id,player_id,hole_number" })
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

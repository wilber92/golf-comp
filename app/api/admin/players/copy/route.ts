import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { from_competition_id, to_competition_id } = await request.json();

  // Fetch players from source competition
  const { data: sourcePlayers, error: fetchErr } = await supabase
    .from("players")
    .select("name, handicap")
    .eq("competition_id", from_competition_id)
    .order("name");

  if (fetchErr) return NextResponse.json({ error: fetchErr.message }, { status: 500 });
  if (!sourcePlayers || sourcePlayers.length === 0) {
    return NextResponse.json({ error: "No players found in source competition" }, { status: 400 });
  }

  // Insert copies into target competition
  const rows = sourcePlayers.map((p) => ({
    competition_id: to_competition_id,
    name: p.name,
    handicap: p.handicap,
  }));

  const { data, error } = await supabase.from("players").insert(rows).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

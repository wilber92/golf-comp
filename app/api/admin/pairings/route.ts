import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const roundId = request.nextUrl.searchParams.get("round_id");
  if (!roundId) return NextResponse.json({ error: "round_id required" }, { status: 400 });

  const { data: pairings, error: pErr } = await supabase
    .from("pairings")
    .select("*")
    .eq("round_id", roundId)
    .order("group_number");

  if (pErr) return NextResponse.json({ error: pErr.message }, { status: 500 });

  const pairingIds = (pairings || []).map((p: { id: string }) => p.id);
  let pairingPlayers: { pairing_id: string; player_id: string }[] = [];
  if (pairingIds.length > 0) {
    const { data } = await supabase
      .from("pairing_players")
      .select("*")
      .in("pairing_id", pairingIds);
    pairingPlayers = data || [];
  }

  const result = (pairings || []).map((p: { id: string }) => ({
    ...p,
    player_ids: pairingPlayers
      .filter((pp) => pp.pairing_id === p.id)
      .map((pp) => pp.player_id),
  }));

  return NextResponse.json(result);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { round_id, group_number, tee_time, player_ids } = await request.json();

  const { data: pairing, error: pErr } = await supabase
    .from("pairings")
    .insert({ round_id, group_number, tee_time: tee_time || null })
    .select()
    .single();

  if (pErr) return NextResponse.json({ error: pErr.message }, { status: 500 });

  if (player_ids && player_ids.length > 0) {
    const rows = player_ids.map((pid: string) => ({
      pairing_id: pairing.id,
      player_id: pid,
    }));
    const { error: ppErr } = await supabase.from("pairing_players").insert(rows);
    if (ppErr) return NextResponse.json({ error: ppErr.message }, { status: 500 });
  }

  return NextResponse.json({ ...pairing, player_ids: player_ids || [] });
}

export async function PUT(request: NextRequest) {
  const supabase = getSupabase();
  const { id, group_number, tee_time, player_ids } = await request.json();

  const { error: pErr } = await supabase
    .from("pairings")
    .update({ group_number, tee_time: tee_time || null })
    .eq("id", id);

  if (pErr) return NextResponse.json({ error: pErr.message }, { status: 500 });

  await supabase.from("pairing_players").delete().eq("pairing_id", id);
  if (player_ids && player_ids.length > 0) {
    const rows = player_ids.map((pid: string) => ({
      pairing_id: id,
      player_id: pid,
    }));
    await supabase.from("pairing_players").insert(rows);
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const supabase = getSupabase();
  const { id } = await request.json();
  const { error } = await supabase.from("pairings").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

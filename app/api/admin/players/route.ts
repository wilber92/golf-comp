import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const competitionId = request.nextUrl.searchParams.get("competition_id");
  if (!competitionId) return NextResponse.json({ error: "competition_id required" }, { status: 400 });

  const { data, error } = await supabase
    .from("players")
    .select("*")
    .eq("competition_id", competitionId)
    .order("name");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { competition_id, name, handicap } = await request.json();
  const { data, error } = await supabase
    .from("players")
    .insert({ competition_id, name, handicap })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function PUT(request: NextRequest) {
  const supabase = getSupabase();
  const { id, name, handicap, draw_number } = await request.json();
  const { data, error } = await supabase
    .from("players")
    .update({ name, handicap, draw_number: draw_number ?? null })
    .eq("id", id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest) {
  const supabase = getSupabase();
  const { id } = await request.json();
  const { error } = await supabase.from("players").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET() {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("competitions")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { name } = await request.json();
  const { data, error } = await supabase
    .from("competitions")
    .insert({ name, status: "archived" })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function PUT(request: NextRequest) {
  const supabase = getSupabase();
  const { id, name, status, player_limit } = await request.json();

  // If setting to active, archive all others first
  if (status === "active") {
    await supabase
      .from("competitions")
      .update({ status: "archived" })
      .neq("id", id);
  }

  const updates: Record<string, string | number> = {};
  if (name !== undefined) updates.name = name;
  if (status !== undefined) updates.status = status;
  if (player_limit !== undefined) updates.player_limit = player_limit;

  const { data, error } = await supabase
    .from("competitions")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest) {
  const supabase = getSupabase();
  const { id } = await request.json();
  const { error } = await supabase.from("competitions").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const competitionId = request.nextUrl.searchParams.get("competition_id");
  if (!competitionId) return NextResponse.json({ error: "competition_id required" }, { status: 400 });

  const { data, error } = await supabase
    .from("rounds")
    .select("*")
    .eq("competition_id", competitionId)
    .order("order");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { competition_id, name, format, order, hole_start, hole_end, course_id, tee_time } = await request.json();
  const { data, error } = await supabase
    .from("rounds")
    .insert({ competition_id, name, format, order, hole_start: hole_start ?? 1, hole_end: hole_end ?? 18, course_id: course_id ?? null, tee_time: tee_time ?? null })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function PUT(request: NextRequest) {
  const supabase = getSupabase();
  const { id, name, format, order, hole_start, hole_end, course_id, tee_time } = await request.json();
  const { data, error } = await supabase
    .from("rounds")
    .update({ name, format, order, hole_start, hole_end, course_id: course_id ?? null, tee_time: tee_time ?? null })
    .eq("id", id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function PATCH(request: NextRequest) {
  const supabase = getSupabase();
  const { id, scores_published } = await request.json();
  const { data, error } = await supabase
    .from("rounds")
    .update({ scores_published })
    .eq("id", id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest) {
  const supabase = getSupabase();
  const { id } = await request.json();
  const { error } = await supabase.from("rounds").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

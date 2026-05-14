import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

// GET all courses/venues for a competition
export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const competitionId = request.nextUrl.searchParams.get("competition_id");
  if (!competitionId) return NextResponse.json({ error: "competition_id required" }, { status: 400 });

  const { data, error } = await supabase
    .from("course")
    .select("*")
    .eq("competition_id", competitionId)
    .order("name");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}

// POST — create a new course/venue
export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { competition_id, name, slope_rating, course_rating, par } = await request.json();

  const { data, error } = await supabase
    .from("course")
    .insert({
      competition_id,
      name,
      slope_rating: slope_rating ?? null,
      course_rating: course_rating ?? null,
      par: par ?? null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// PUT — update an existing course/venue by id
export async function PUT(request: NextRequest) {
  const supabase = getSupabase();
  const { id, name, slope_rating, course_rating, par } = await request.json();

  const { data, error } = await supabase
    .from("course")
    .update({
      name,
      slope_rating: slope_rating ?? null,
      course_rating: course_rating ?? null,
      par: par ?? null,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// DELETE — remove a course/venue by id
export async function DELETE(request: NextRequest) {
  const supabase = getSupabase();
  const { id } = await request.json();

  const { error } = await supabase.from("course").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

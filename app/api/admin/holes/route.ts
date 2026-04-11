import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const competitionId = request.nextUrl.searchParams.get("competition_id");
  if (!competitionId) return NextResponse.json({ error: "competition_id required" }, { status: 400 });

  const { data: course } = await supabase
    .from("course")
    .select("id")
    .eq("competition_id", competitionId)
    .maybeSingle();

  if (!course) return NextResponse.json([]);

  const { data, error } = await supabase
    .from("holes")
    .select("*")
    .eq("course_id", course.id)
    .order("hole_number");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { competition_id, holes } = await request.json();

  // Get or create course for this competition
  let { data: course } = await supabase
    .from("course")
    .select("id")
    .eq("competition_id", competition_id)
    .maybeSingle();

  if (!course) {
    const { data: newCourse, error: cErr } = await supabase
      .from("course")
      .insert({ competition_id, name: "" })
      .select()
      .single();
    if (cErr || !newCourse) return NextResponse.json({ error: cErr?.message ?? "Failed to create course" }, { status: 500 });
    course = newCourse;
  }

  const rows = holes.map((h: { hole_number: number; par: number; stroke_index: number; yardage?: number }) => ({
    course_id: course!.id,
    hole_number: h.hole_number,
    par: h.par,
    stroke_index: h.stroke_index,
    yardage: h.yardage ?? null,
  }));

  const { data, error } = await supabase
    .from("holes")
    .upsert(rows, { onConflict: "course_id,hole_number" })
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

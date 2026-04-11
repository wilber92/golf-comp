import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const courseId = request.nextUrl.searchParams.get("course_id");
  const competitionId = request.nextUrl.searchParams.get("competition_id");

  let resolvedCourseId = courseId;

  if (!resolvedCourseId && competitionId) {
    // Backward compat: find first course for the competition
    const { data: course } = await supabase
      .from("course")
      .select("id")
      .eq("competition_id", competitionId)
      .order("name")
      .limit(1)
      .maybeSingle();
    resolvedCourseId = course?.id ?? null;
  }

  if (!resolvedCourseId) return NextResponse.json([]);

  const { data, error } = await supabase
    .from("holes")
    .select("*")
    .eq("course_id", resolvedCourseId)
    .order("hole_number");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { competition_id, course_id, holes } = await request.json();

  let resolvedCourseId = course_id;

  if (!resolvedCourseId && competition_id) {
    // Backward compat: find or create first course for the competition
    let { data: course } = await supabase
      .from("course")
      .select("id")
      .eq("competition_id", competition_id)
      .order("name")
      .limit(1)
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
    resolvedCourseId = course?.id ?? null;
  }

  if (!resolvedCourseId) return NextResponse.json({ error: "course_id or competition_id required" }, { status: 400 });

  const rows = holes.map((h: { hole_number: number; par: number; stroke_index: number; yardage?: number }) => ({
    course_id: resolvedCourseId,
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

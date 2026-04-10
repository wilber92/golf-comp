import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET() {
  const supabase = getSupabase();
  const { data: course } = await supabase.from("course").select("id").single();
  if (!course) return NextResponse.json({ error: "No course found" }, { status: 500 });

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
  const { data: course } = await supabase.from("course").select("id").single();
  if (!course) return NextResponse.json({ error: "No course found" }, { status: 500 });

  const holes = await request.json();

  const rows = holes.map((h: { hole_number: number; par: number; stroke_index: number; yardage?: number }) => ({
    course_id: course.id,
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

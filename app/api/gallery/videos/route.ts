import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const supabase = getSupabase();
  const competitionId = request.nextUrl.searchParams.get("competition_id");

  let query = supabase.from("videos").select("*").order("created_at", { ascending: false });
  if (competitionId) {
    query = query.eq("competition_id", competitionId);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

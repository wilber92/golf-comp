import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

// POST /api/admin/gallery/videos — add a video embed link
export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  const { competition_id, embed_url, title, uploaded_by } = await request.json();

  if (!embed_url) {
    return NextResponse.json({ error: "embed_url required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("videos")
    .insert({ competition_id: competition_id || null, embed_url, title: title || null, uploaded_by: uploaded_by || null })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// DELETE /api/admin/gallery/videos — delete a video
export async function DELETE(request: NextRequest) {
  const supabase = getSupabase();
  const { id } = await request.json();

  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const { error } = await supabase.from("videos").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

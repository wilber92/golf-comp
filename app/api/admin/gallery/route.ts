import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase-server";

// DELETE /api/admin/gallery — delete a photo (storage + DB row)
export async function DELETE(request: NextRequest) {
  const supabase = getSupabase();
  const { id, storage_path } = await request.json();

  if (!id || !storage_path) {
    return NextResponse.json({ error: "id and storage_path required" }, { status: 400 });
  }

  const { error: storageError } = await supabase.storage
    .from("golf-photos")
    .remove([storage_path]);

  if (storageError) {
    return NextResponse.json({ error: storageError.message }, { status: 500 });
  }

  const { error: dbError } = await supabase.from("photos").delete().eq("id", id);
  if (dbError) return NextResponse.json({ error: dbError.message }, { status: 500 });

  return NextResponse.json({ success: true });
}

import { getSupabase } from "@/lib/supabase-server";
import { GalleryClient } from "@/app/components/GalleryClient";
import type { Competition, Photo } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const supabase = getSupabase();

  const [{ data: competitions }, { data: photos }] = await Promise.all([
    supabase.from("competitions").select("*").order("created_at", { ascending: false }),
    supabase.from("photos").select("*").order("created_at", { ascending: false }),
  ]);

  return (
    <GalleryClient
      competitions={(competitions ?? []) as Competition[]}
      initialPhotos={(photos ?? []) as Photo[]}
    />
  );
}

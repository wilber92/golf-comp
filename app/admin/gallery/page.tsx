"use client";

import { useEffect, useState } from "react";
import { useCompetition } from "../competition-context";
import type { Photo } from "@/lib/types";

export default function AdminGalleryPage() {
  const { competitionId } = useCompetition();
  const [photos, setPhotos] = useState<Photo[]>([]);

  useEffect(() => {
    if (!competitionId) return;
    fetch(`/api/gallery/photos?competition_id=${competitionId}`)
      .then((r) => r.json())
      .then(setPhotos);
  }, [competitionId]);

  async function deletePhoto(photo: Photo) {
    if (!confirm("Delete this photo?")) return;
    const res = await fetch("/api/admin/gallery", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: photo.id, storage_path: photo.storage_path }),
    });
    if (res.ok) setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
  }

  if (!competitionId) {
    return <p className="text-gray-500 text-center py-12">Select a competition first.</p>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-4">Gallery</h1>
      <p className="text-gray-600 text-sm mb-6">Photos ({photos.length})</p>

      {photos.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No photos for this competition yet.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {photos.map((photo) => (
            <div key={photo.id} className="relative group rounded-lg overflow-hidden bg-gray-100">
              <img
                src={photo.public_url}
                alt={photo.caption || "Photo"}
                className="w-full aspect-square object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-end">
                <div className="w-full p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="flex items-end justify-between">
                    <div className="text-white text-xs">
                      {photo.uploaded_by && <p className="font-medium">{photo.uploaded_by}</p>}
                      {photo.caption && <p className="opacity-80">{photo.caption}</p>}
                      <p className="opacity-60">{photo.category}</p>
                    </div>
                    <button
                      onClick={() => deletePhoto(photo)}
                      className="bg-red-600 hover:bg-red-700 text-white text-xs px-2 py-1 rounded font-medium shrink-0"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

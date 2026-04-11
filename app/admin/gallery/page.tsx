"use client";

import { useEffect, useState } from "react";
import { useCompetition } from "../competition-context";
import type { Photo, Video } from "@/lib/types";

function toEmbedUrl(url: string): string | null {
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  return url;
}

export default function AdminGalleryPage() {
  const { competitionId } = useCompetition();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [tab, setTab] = useState<"photos" | "videos">("photos");

  // Video form
  const [videoUrl, setVideoUrl] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [addingVideo, setAddingVideo] = useState(false);

  useEffect(() => {
    if (!competitionId) return;
    fetch(`/api/gallery/photos?competition_id=${competitionId}`)
      .then((r) => r.json())
      .then(setPhotos);
    fetch(`/api/gallery/videos?competition_id=${competitionId}`)
      .then((r) => r.json())
      .then(setVideos);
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

  async function addVideo() {
    if (!videoUrl.trim()) return;
    setAddingVideo(true);
    const res = await fetch("/api/admin/gallery/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        competition_id: competitionId,
        embed_url: videoUrl.trim(),
        title: videoTitle.trim() || null,
        uploaded_by: "Admin",
      }),
    });
    if (res.ok) {
      const video = await res.json();
      setVideos((prev) => [video, ...prev]);
      setVideoUrl("");
      setVideoTitle("");
    }
    setAddingVideo(false);
  }

  async function deleteVideo(id: string) {
    if (!confirm("Delete this video?")) return;
    const res = await fetch("/api/admin/gallery/videos", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) setVideos((prev) => prev.filter((v) => v.id !== id));
  }

  if (!competitionId) {
    return <p className="text-gray-500 text-center py-12">Select a competition first.</p>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-4">Gallery</h1>

      {/* Tab switcher */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setTab("photos")}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${
            tab === "photos" ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-700 hover:bg-gray-300"
          }`}
        >
          Photos ({photos.length})
        </button>
        <button
          onClick={() => setTab("videos")}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${
            tab === "videos" ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-700 hover:bg-gray-300"
          }`}
        >
          Videos ({videos.length})
        </button>
      </div>

      {tab === "photos" ? (
        <>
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
        </>
      ) : (
        <>
          {/* Add video form */}
          <div className="bg-white border rounded-xl p-4 mb-4">
            <h3 className="font-semibold text-gray-900 text-sm mb-3">Add Video Link</h3>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="YouTube or Vimeo URL"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <input
                type="text"
                placeholder="Title (optional)"
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                onClick={addVideo}
                disabled={!videoUrl.trim() || addingVideo}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-50"
              >
                {addingVideo ? "Adding..." : "Add"}
              </button>
            </div>
          </div>

          {videos.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No videos for this competition yet.</p>
          ) : (
            <div className="space-y-3">
              {videos.map((video) => {
                const embedSrc = toEmbedUrl(video.embed_url);
                return (
                  <div key={video.id} className="bg-white border rounded-xl overflow-hidden">
                    {embedSrc && (
                      <div className="aspect-video">
                        <iframe
                          src={embedSrc}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    )}
                    <div className="flex items-center justify-between px-4 py-2">
                      <div>
                        {video.title && <p className="text-sm font-medium text-gray-900">{video.title}</p>}
                        <p className="text-xs text-gray-500">{video.embed_url}</p>
                      </div>
                      <button
                        onClick={() => deleteVideo(video.id)}
                        className="text-red-600 hover:text-red-700 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

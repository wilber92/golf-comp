"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import type { Competition, Photo, Video } from "@/lib/types";
import { UploadModal } from "./UploadModal";

type Props = {
  competitions: Competition[];
  initialPhotos: Photo[];
  initialVideos: Video[];
};

function toEmbedUrl(url: string): string | null {
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  return url;
}

const CATEGORY_LABELS: Record<string, string> = {
  all: "All",
  general: "General",
  course: "Course",
  event: "Event / Group",
  scorecard: "Scorecard",
};

export function GalleryClient({ competitions, initialPhotos, initialVideos }: Props) {
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  const [mediaTab, setMediaTab] = useState<"photos" | "videos">("photos");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [videos] = useState<Video[]>(initialVideos);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const filteredPhotos = useMemo(() => {
    let list = photos;
    if (selectedCompId) list = list.filter((p) => p.competition_id === selectedCompId);
    if (categoryFilter !== "all") list = list.filter((p) => p.category === categoryFilter);
    return list;
  }, [photos, selectedCompId, categoryFilter]);

  const filteredVideos = useMemo(() => {
    if (selectedCompId) return videos.filter((v) => v.competition_id === selectedCompId);
    return videos;
  }, [videos, selectedCompId]);

  const activeCategories = useMemo(() => {
    const relevantPhotos = selectedCompId
      ? photos.filter((p) => p.competition_id === selectedCompId)
      : photos;
    const cats = new Set(relevantPhotos.map((p) => p.category));
    return cats;
  }, [photos, selectedCompId]);

  function handleUploaded(photo: Photo) {
    setPhotos((prev) => [photo, ...prev]);
    setUploadOpen(false);
    setMediaTab("photos");
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-800 via-emerald-700 to-emerald-600">
      {/* Header */}
      <div className="px-4 pt-6 pb-4 max-w-5xl mx-auto">
        <h1 className="text-3xl font-extrabold text-white text-center mb-4">
          {competitions.find((c) => c.status === "active")?.name ?? "Gallery"}
        </h1>

        {/* Page navigation — mirrors homepage toggle */}
        <div className="flex justify-center mb-4">
          <div className="inline-flex bg-white/[0.12] border border-white/[0.15] rounded-full p-1">
            <Link
              href="/"
              className="px-5 py-1.5 rounded-full text-white/70 hover:text-white text-sm font-medium transition-colors"
            >
              Leaderboard
            </Link>
            <span className="px-5 py-1.5 rounded-full bg-white text-emerald-800 text-sm font-semibold">
              Gallery
            </span>
          </div>
        </div>

        <p className="text-white/60 text-sm text-center">Photos &amp; videos from the lads</p>
      </div>

      {/* Competition tabs */}
      {competitions.length > 1 && (
        <div className="px-4 max-w-5xl mx-auto">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button
              onClick={() => setSelectedCompId(null)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                !selectedCompId
                  ? "bg-white text-emerald-800"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              All
            </button>
            {competitions.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCompId(c.id)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedCompId === c.id
                    ? "bg-white text-emerald-800"
                    : "bg-white/15 text-white hover:bg-white/25"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Photos / Videos tabs + Upload button */}
      <div className="px-4 max-w-5xl mx-auto mt-3">
        <div className="flex items-center justify-between">
          <div className="flex gap-1 bg-white/10 rounded-lg p-1">
            <button
              onClick={() => setMediaTab("photos")}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                mediaTab === "photos" ? "bg-white text-emerald-800" : "text-white hover:bg-white/10"
              }`}
            >
              Photos{filteredPhotos.length > 0 && ` (${filteredPhotos.length})`}
            </button>
            <button
              onClick={() => setMediaTab("videos")}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                mediaTab === "videos" ? "bg-white text-emerald-800" : "text-white hover:bg-white/10"
              }`}
            >
              Videos{filteredVideos.length > 0 && ` (${filteredVideos.length})`}
            </button>
          </div>

          <button
            onClick={() => setUploadOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/20 hover:bg-white/30 text-white text-sm font-medium transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Upload
          </button>
        </div>
      </div>

      {/* Category filter (photos only) */}
      {mediaTab === "photos" && activeCategories.size > 1 && (
        <div className="px-4 max-w-5xl mx-auto mt-3">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide">
            {Object.entries(CATEGORY_LABELS).map(([key, label]) =>
              key === "all" || activeCategories.has(key) ? (
                <button
                  key={key}
                  onClick={() => setCategoryFilter(key)}
                  className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                    categoryFilter === key
                      ? "bg-amber-400 text-emerald-900"
                      : "bg-white/10 text-white/80 hover:bg-white/20"
                  }`}
                >
                  {label}
                </button>
              ) : null
            )}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="px-4 max-w-5xl mx-auto mt-4 pb-12">
        {mediaTab === "photos" ? (
          filteredPhotos.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-white/50 text-lg">No photos yet</p>
              <button
                onClick={() => setUploadOpen(true)}
                className="mt-3 text-amber-300 hover:text-amber-200 text-sm font-medium"
              >
                Be the first to upload one
              </button>
            </div>
          ) : (
            <div className="columns-2 md:columns-3 gap-3 space-y-3">
              {filteredPhotos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="break-inside-avoid cursor-pointer group"
                  onClick={() => setLightboxIdx(idx)}
                >
                  <div className="rounded-xl overflow-hidden bg-white/10">
                    <img
                      src={photo.public_url}
                      alt={photo.caption || "Golf photo"}
                      className="w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    {(photo.caption || photo.uploaded_by) && (
                      <div className="px-3 py-2">
                        {photo.caption && (
                          <p className="text-white text-sm">{photo.caption}</p>
                        )}
                        {photo.uploaded_by && (
                          <p className="text-white/50 text-xs mt-0.5">{photo.uploaded_by}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          filteredVideos.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-white/50 text-lg">No videos yet</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredVideos.map((video) => {
                const embedSrc = toEmbedUrl(video.embed_url);
                return (
                  <div key={video.id} className="rounded-xl overflow-hidden bg-white/10">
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
                    {(video.title || video.uploaded_by) && (
                      <div className="px-3 py-2">
                        {video.title && <p className="text-white text-sm font-medium">{video.title}</p>}
                        {video.uploaded_by && <p className="text-white/50 text-xs mt-0.5">{video.uploaded_by}</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>

      {/* Lightbox */}
      {lightboxIdx !== null && filteredPhotos[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            className="absolute top-4 right-4 text-white/70 hover:text-white text-3xl z-10"
            onClick={() => setLightboxIdx(null)}
          >
            &times;
          </button>

          {/* Previous */}
          {lightboxIdx > 0 && (
            <button
              className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white text-4xl z-10"
              onClick={(e) => { e.stopPropagation(); setLightboxIdx(lightboxIdx - 1); }}
            >
              &lsaquo;
            </button>
          )}
          {/* Next */}
          {lightboxIdx < filteredPhotos.length - 1 && (
            <button
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/60 hover:text-white text-4xl z-10"
              onClick={(e) => { e.stopPropagation(); setLightboxIdx(lightboxIdx + 1); }}
            >
              &rsaquo;
            </button>
          )}

          <img
            src={filteredPhotos[lightboxIdx].public_url}
            alt={filteredPhotos[lightboxIdx].caption || "Photo"}
            className="max-w-full max-h-[90vh] object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />

          {filteredPhotos[lightboxIdx].caption && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white text-sm bg-black/50 px-4 py-2 rounded-lg">
              {filteredPhotos[lightboxIdx].caption}
            </div>
          )}
        </div>
      )}

      {/* Upload modal */}
      {uploadOpen && (
        <UploadModal
          competitionId={selectedCompId || competitions[0]?.id || null}
          onClose={() => setUploadOpen(false)}
          onUploaded={handleUploaded}
        />
      )}
    </div>
  );
}

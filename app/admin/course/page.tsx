"use client";

import { useState, useEffect } from "react";
import { useCompetition } from "@/app/admin/competition-context";
import type { Course } from "@/lib/types";

type HoleRow = {
  hole_number: number;
  par: number;
  stroke_index: number;
  yardage: string;
};

function emptyHoles(): HoleRow[] {
  return Array.from({ length: 18 }, (_, i) => ({
    hole_number: i + 1,
    par: 4,
    stroke_index: i + 1,
    yardage: "",
  }));
}

export default function CoursePage() {
  const { competitionId: compId } = useCompetition();
  const [venues, setVenues] = useState<Course[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);

  // New venue form
  const [newName, setNewName] = useState("");
  const [newSlope, setNewSlope] = useState("");
  const [newCourseRating, setNewCourseRating] = useState("");
  const [newPar, setNewPar] = useState("");

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlope, setEditSlope] = useState("");
  const [editCourseRating, setEditCourseRating] = useState("");
  const [editPar, setEditPar] = useState("");

  // Holes for the selected venue
  const [holes, setHoles] = useState<HoleRow[]>(emptyHoles());
  const [holesSaving, setHolesSaving] = useState(false);
  const [holesMessage, setHolesMessage] = useState("");

  async function loadVenues() {
    if (!compId) return;
    const res = await fetch(`/api/admin/course?competition_id=${compId}`);
    const data = await res.json();
    if (Array.isArray(data)) setVenues(data);
  }

  async function loadHoles(courseId: string) {
    setHoles(emptyHoles());
    const res = await fetch(`/api/admin/holes?course_id=${courseId}`);
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      const mapped = emptyHoles().map((h) => {
        const existing = data.find((d: { hole_number: number }) => d.hole_number === h.hole_number);
        if (existing) {
          return {
            hole_number: existing.hole_number,
            par: existing.par,
            stroke_index: existing.stroke_index,
            yardage: existing.yardage?.toString() ?? "",
          };
        }
        return h;
      });
      setHoles(mapped);
    }
  }

  useEffect(() => {
    setSelectedVenueId(null);
    setVenues([]);
    loadVenues();
  }, [compId]);

  useEffect(() => {
    if (selectedVenueId) {
      loadHoles(selectedVenueId);
      setHolesMessage("");
    }
  }, [selectedVenueId]);

  async function handleAddVenue(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !compId) return;
    await fetch("/api/admin/course", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        competition_id: compId,
        name: newName.trim(),
        slope_rating: newSlope ? parseFloat(newSlope) : null,
        course_rating: newCourseRating ? parseFloat(newCourseRating) : null,
        par: newPar ? parseInt(newPar) : null,
      }),
    });
    setNewName("");
    setNewSlope("");
    setNewCourseRating("");
    setNewPar("");
    loadVenues();
  }

  function startEdit(venue: Course) {
    setEditingId(venue.id);
    setEditName(venue.name);
    setEditSlope(venue.slope_rating != null ? venue.slope_rating.toString() : "");
    setEditCourseRating(venue.course_rating != null ? venue.course_rating.toString() : "");
    setEditPar(venue.par != null ? venue.par.toString() : "");
  }

  async function handleSaveVenue(id: string) {
    await fetch("/api/admin/course", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        name: editName.trim(),
        slope_rating: editSlope ? parseFloat(editSlope) : null,
        course_rating: editCourseRating ? parseFloat(editCourseRating) : null,
        par: editPar ? parseInt(editPar) : null,
      }),
    });
    setEditingId(null);
    loadVenues();
  }

  async function handleDeleteVenue(id: string) {
    if (!confirm("Delete this venue and all its hole data?")) return;
    await fetch("/api/admin/course", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (selectedVenueId === id) setSelectedVenueId(null);
    loadVenues();
  }

  function updateHole(index: number, field: keyof HoleRow, value: string) {
    setHoles((prev) => {
      const updated = [...prev];
      if (field === "yardage") {
        updated[index] = { ...updated[index], yardage: value };
      } else if (field === "par" || field === "stroke_index") {
        updated[index] = { ...updated[index], [field]: parseInt(value) || 0 };
      }
      return updated;
    });
  }

  async function handleSaveHoles() {
    if (!selectedVenueId) return;
    setHolesSaving(true);
    setHolesMessage("");
    const holesPayload = holes.map((h) => ({
      hole_number: h.hole_number,
      par: h.par,
      stroke_index: h.stroke_index,
      yardage: h.yardage ? parseInt(h.yardage) : null,
    }));
    const res = await fetch("/api/admin/holes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ course_id: selectedVenueId, holes: holesPayload }),
    });
    setHolesSaving(false);
    setHolesMessage(res.ok ? "Saved!" : "Error saving");
  }

  const selectedVenue = venues.find((v) => v.id === selectedVenueId);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Venues & Courses</h1>
      <p className="text-sm text-gray-500 mb-6">
        Add each venue (Priest, Hunt, Hexham). Slope and course rating are used to calculate adjusted handicaps on the schedule.
      </p>

      {/* Add venue form — stacks on mobile */}
      <form onSubmit={handleAddVenue} className="mb-6">
        <div className="flex flex-col gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Venue name (e.g. Priest)"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900"
          />
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">Slope rating</label>
              <input
                type="number"
                value={newSlope}
                onChange={(e) => setNewSlope(e.target.value)}
                placeholder="e.g. 125"
                className="w-full px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
                step="0.1"
                min="55"
                max="155"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">Course rating</label>
              <input
                type="number"
                value={newCourseRating}
                onChange={(e) => setNewCourseRating(e.target.value)}
                placeholder="e.g. 71.2"
                className="w-full px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
                step="0.1"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">Par</label>
              <input
                type="number"
                value={newPar}
                onChange={(e) => setNewPar(e.target.value)}
                placeholder="e.g. 72"
                className="w-full px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
                step="1"
                min="60"
                max="80"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={!newName.trim()}
            className="w-full py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 active:bg-green-800 disabled:opacity-50"
          >
            Add Venue
          </button>
        </div>
      </form>

      {/* Venue list */}
      {venues.length === 0 && (
        <p className="text-sm text-gray-500 italic mb-6">No venues yet. Add Priest, Hunt, and Hexham above.</p>
      )}
      <div className="space-y-3 mb-8">
        {venues.map((venue) => (
          <div
            key={venue.id}
            className={`bg-white p-4 rounded-lg shadow-sm border-2 transition-colors ${
              selectedVenueId === venue.id ? "border-green-500" : "border-transparent"
            }`}
          >
            {editingId === venue.id ? (
              /* Edit mode — stacked on mobile */
              <div className="space-y-2">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Venue name"
                  className="w-full px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
                />
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">Slope</label>
                    <input
                      type="number"
                      value={editSlope}
                      onChange={(e) => setEditSlope(e.target.value)}
                      className="w-full px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
                      step="0.1"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">Course rating</label>
                    <input
                      type="number"
                      value={editCourseRating}
                      onChange={(e) => setEditCourseRating(e.target.value)}
                      className="w-full px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
                      step="0.1"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">Par</label>
                    <input
                      type="number"
                      value={editPar}
                      onChange={(e) => setEditPar(e.target.value)}
                      className="w-full px-3 py-3 border border-gray-300 rounded-lg text-gray-900"
                      step="1"
                      min="60"
                      max="80"
                    />
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => handleSaveVenue(venue.id)}
                    className="flex-1 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 active:bg-green-800"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              /* Display mode */
              <div>
                <div className="flex items-start gap-2 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-gray-900">{venue.name}</div>
                    <div className="text-sm text-gray-500 mt-0.5">
                      {venue.slope_rating != null ? `Slope ${venue.slope_rating}` : "No slope set"}
                      {venue.course_rating != null && ` · CR ${venue.course_rating}`}
                      {venue.par != null && ` · Par ${venue.par}`}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedVenueId(selectedVenueId === venue.id ? null : venue.id)}
                    className="flex-1 px-3 py-2.5 text-sm bg-blue-50 text-blue-600 rounded-lg border border-blue-200 font-medium active:bg-blue-100"
                  >
                    {selectedVenueId === venue.id ? "Hide holes" : "Edit holes"}
                  </button>
                  <button
                    onClick={() => startEdit(venue)}
                    className="flex-1 px-3 py-2.5 text-sm bg-gray-100 text-gray-700 rounded-lg font-medium active:bg-gray-200"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteVenue(venue.id)}
                    className="flex-1 px-3 py-2.5 text-sm bg-red-50 text-red-600 rounded-lg border border-red-200 font-medium active:bg-red-100"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Hole editor for selected venue */}
      {selectedVenue && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Holes — {selectedVenue.name}
          </h2>

          <div className="bg-white rounded-lg shadow-sm overflow-hidden mb-4">
            {/* Header */}
            <div className="grid grid-cols-4 gap-2 px-4 py-2 bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <div>Hole</div>
              <div>Par</div>
              <div>SI</div>
              <div>Yards</div>
            </div>
            {/* Rows */}
            {holes.map((hole, i) => (
              <div
                key={hole.hole_number}
                className={`grid grid-cols-4 gap-2 px-4 py-2 items-center ${
                  i % 2 === 0 ? "bg-white" : "bg-gray-50"
                } ${i === 8 ? "border-b-4 border-emerald-200" : "border-b border-gray-100"}`}
              >
                <div className="text-sm font-semibold text-gray-700">{hole.hole_number}</div>
                <div>
                  <input
                    type="number"
                    value={hole.par}
                    onChange={(e) => updateHole(i, "par", e.target.value)}
                    className="w-full px-2 py-2 border border-gray-300 rounded-lg text-gray-900 text-center"
                    min={3}
                    max={5}
                  />
                </div>
                <div>
                  <input
                    type="number"
                    value={hole.stroke_index}
                    onChange={(e) => updateHole(i, "stroke_index", e.target.value)}
                    className="w-full px-2 py-2 border border-gray-300 rounded-lg text-gray-900 text-center"
                    min={1}
                    max={18}
                  />
                </div>
                <div>
                  <input
                    type="number"
                    value={hole.yardage}
                    onChange={(e) => updateHole(i, "yardage", e.target.value)}
                    className="w-full px-2 py-2 border border-gray-300 rounded-lg text-gray-900 text-center"
                    placeholder="—"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              onClick={handleSaveHoles}
              disabled={holesSaving}
              className="w-full sm:w-auto px-8 py-3.5 bg-green-600 text-white rounded-lg font-semibold text-base hover:bg-green-700 active:bg-green-800 disabled:opacity-50"
            >
              {holesSaving ? "Saving..." : "Save Holes"}
            </button>
            {holesMessage && (
              <span className={`text-sm font-medium text-center sm:text-left ${holesMessage === "Saved!" ? "text-green-600" : "text-red-600"}`}>
                {holesMessage}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

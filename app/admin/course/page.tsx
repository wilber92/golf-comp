"use client";

import { useState, useEffect } from "react";
import { useCompetition } from "@/app/admin/competition-context";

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
  const [courseName, setCourseName] = useState("");
  const [holes, setHoles] = useState<HoleRow[]>(emptyHoles());
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!compId) return;
    setCourseName("");
    setHoles(emptyHoles());

    fetch(`/api/admin/course?competition_id=${compId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data?.name) setCourseName(data.name);
      });

    fetch(`/api/admin/holes?competition_id=${compId}`)
      .then((r) => r.json())
      .then((data) => {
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
      });
  }, [compId]);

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

  async function handleSave() {
    if (!compId) return;
    setSaving(true);
    setMessage("");

    await fetch("/api/admin/course", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ competition_id: compId, name: courseName }),
    });

    const holesPayload = holes.map((h) => ({
      hole_number: h.hole_number,
      par: h.par,
      stroke_index: h.stroke_index,
      yardage: h.yardage ? parseInt(h.yardage) : null,
    }));

    const res = await fetch("/api/admin/holes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ competition_id: compId, holes: holesPayload }),
    });

    setSaving(false);
    setMessage(res.ok ? "Saved!" : "Error saving");
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Course Setup</h1>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">Course Name</label>
        <input
          type="text"
          value={courseName}
          onChange={(e) => setCourseName(e.target.value)}
          className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
          placeholder="e.g. Royal Troon"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-600">
              <th className="py-2 pr-3">Hole</th>
              <th className="py-2 pr-3">Par</th>
              <th className="py-2 pr-3">SI</th>
              <th className="py-2">Yardage</th>
            </tr>
          </thead>
          <tbody>
            {holes.map((hole, i) => (
              <tr key={hole.hole_number} className={i === 8 ? "border-b-2 border-gray-300" : ""}>
                <td className="py-1 pr-3 font-medium text-gray-900">{hole.hole_number}</td>
                <td className="py-1 pr-3">
                  <input
                    type="number"
                    value={hole.par}
                    onChange={(e) => updateHole(i, "par", e.target.value)}
                    className="w-16 px-2 py-1 border border-gray-300 rounded text-gray-900"
                    min={3}
                    max={5}
                  />
                </td>
                <td className="py-1 pr-3">
                  <input
                    type="number"
                    value={hole.stroke_index}
                    onChange={(e) => updateHole(i, "stroke_index", e.target.value)}
                    className="w-16 px-2 py-1 border border-gray-300 rounded text-gray-900"
                    min={1}
                    max={18}
                  />
                </td>
                <td className="py-1">
                  <input
                    type="number"
                    value={hole.yardage}
                    onChange={(e) => updateHole(i, "yardage", e.target.value)}
                    className="w-20 px-2 py-1 border border-gray-300 rounded text-gray-900"
                    placeholder="—"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Course"}
        </button>
        {message && <span className="text-sm text-gray-600">{message}</span>}
      </div>
    </div>
  );
}

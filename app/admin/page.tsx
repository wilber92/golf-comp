import Link from "next/link";

const sections = [
  { href: "/admin/course", title: "Course", description: "Set course name and hole details" },
  { href: "/admin/players", title: "Players", description: "Add and manage the 16 players" },
  { href: "/admin/rounds", title: "Rounds", description: "Create rounds and set up pairings" },
  { href: "/admin/scores", title: "Scores", description: "Enter stableford scores per round" },
];

export default function AdminDashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Admin Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="block p-6 bg-white rounded-lg shadow hover:shadow-md transition-shadow"
          >
            <h2 className="text-lg font-semibold text-gray-900">{section.title}</h2>
            <p className="text-sm text-gray-600 mt-1">{section.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

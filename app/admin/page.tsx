import Link from "next/link";

const sections = [
  { href: "/admin/competitions", title: "Competitions", description: "Create and manage competitions", icon: "🏆" },
  { href: "/admin/course", title: "Course", description: "Set course name and hole details", icon: "⛳" },
  { href: "/admin/players", title: "Players", description: "Add and manage players", icon: "👥" },
  { href: "/admin/rounds", title: "Rounds", description: "Create rounds and set up pairings", icon: "📋" },
  { href: "/admin/scores", title: "Scores", description: "Enter stableford scores per round", icon: "📊" },
];

export default function AdminDashboard() {
  return (
    <div>
      <h1 className="text-2xl font-extrabold text-gray-900 mb-6">Admin Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="block p-6 bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-700 to-emerald-500 rounded-lg flex items-center justify-center text-lg mb-3">
              {section.icon}
            </div>
            <h2 className="text-base font-bold text-gray-900">{section.title}</h2>
            <p className="text-sm text-gray-500 mt-1">{section.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

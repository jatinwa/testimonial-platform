import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Submit a testimonial", end: true },
  { to: "/wall", label: "Wall of Love" },
  { to: "/dashboard", label: "Dashboard" },
];

export default function Header() {
  return (
    <header className="border-b border-zinc-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <span className="text-sm font-semibold tracking-tight text-zinc-900">
          Testimonials
        </span>
        <nav className="flex gap-1 rounded-full bg-zinc-100 p-1 text-sm">
          {links.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `rounded-full px-3 py-1.5 font-medium transition-colors ${
                  isActive ? "bg-white text-brand-700 shadow-sm" : "text-zinc-500 hover:text-zinc-800"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

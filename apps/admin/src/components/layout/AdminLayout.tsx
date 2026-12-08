import { NavLink, Outlet } from "react-router";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Dashboard", to: "/", end: true },
  { label: "Pages", to: "/pages", end: false },
  { label: "Projects", to: "/projects", end: false },
  { label: "Settings", to: "/settings", end: false },
];

export function AdminLayout() {
  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r border-border p-4">
        <p className="mb-6 px-2 text-sm font-semibold tracking-widest">ARTRIUM ADMIN</p>
        <nav className="flex flex-col gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn("rounded-md px-3 py-2 text-sm transition-colors hover:bg-muted", isActive && "bg-muted font-medium")
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-8">
        <Outlet />
      </main>
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { CalendarDays, Package, Pill } from "lucide-react";

const TABS = [
  { to: "/", label: "Home", icon: Pill },
  { to: "/schedule", label: "Schedule", icon: CalendarDays },
  { to: "/stock", label: "Stock", icon: Package },
] as const;

export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t bg-card"
    >
      <ul className="grid grid-cols-3">
        {TABS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact: true, includeSearch: false }}
              className="flex h-[68px] flex-col items-center justify-center gap-1 text-sm font-bold text-muted-foreground"
              activeProps={{ className: "text-primary", "aria-current": "page" }}
            >
              <Icon className="size-6" aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

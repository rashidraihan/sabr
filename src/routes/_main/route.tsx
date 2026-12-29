import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, useLocation, useRouter } from "@tanstack/react-router";
import { BarChart3, CalendarCheck2, CalendarDays, Grid3x3, Swords } from "lucide-react";
import { useEffect } from "react";
import { HabitProof } from "@/components/app/HabitProof";
import { Logo } from "@/components/app/Logo";
import { Celebration } from "@/components/app/Celebration";
import { ReminderWatcher } from "@/components/app/ReminderWatcher";
import { Splash } from "@/components/app/Splash";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { TimeLeft } from "@/components/app/TimeLeft";
import { Tour } from "@/components/app/Tour";
import { UpdateWatcher } from "@/components/app/UpdateWatcher";
import { DB_KEY, profileQuery } from "@/lib/data";
import { subscribeDB } from "@/lib/store";
import { useSectionOverride } from "@/lib/section-theme";
import { setTimeFormat } from "@/lib/time-format";
import { useAvailableUpdate } from "@/lib/update-state";

// Data lives on the device, so these pages render in the browser only.
export const Route = createFileRoute("/_main")({
  ssr: false,
  component: AppLayout,
});

// `section` picks the tab's own colour (see "Section colours" in styles.css).
const NAV = [
  { to: "/today", label: "Today", icon: CalendarCheck2, section: "today" },
  { to: "/habits", label: "Habits", icon: Swords, section: "habits" },
  { to: "/calendar", label: "Calendar", icon: CalendarDays, section: "calendar" },
  { to: "/streaks", label: "Streaks", icon: Grid3x3, section: "streaks" },
  { to: "/stats", label: "Profile", icon: BarChart3, section: "profile" },
] as const;

/** A nav icon, with a small dot on Profile while a newer Sabr is waiting. */
function NavIcon({
  icon: Icon,
  dot,
  className,
}: {
  icon: (typeof NAV)[number]["icon"];
  dot: boolean;
  className: string;
}) {
  return (
    <span className="relative inline-flex">
      <Icon className={className} />
      {dot && (
        <span
          className="absolute -right-1 -top-0.5 size-2 rounded-full bg-primary ring-2 ring-background"
          role="img"
          aria-label="Update available"
        />
      )}
    </span>
  );
}

function AppLayout() {
  const qc = useQueryClient();
  const { data: profile } = useQuery(profileQuery);
  const timeFormat = profile?.time_format ?? "auto";
  // Set before the pages render so every time on screen follows the chosen clock.
  setTimeFormat(timeFormat);
  const update = useAvailableUpdate();
  const router = useRouter();
  const { pathname } = useLocation();
  const override = useSectionOverride();
  const section = override ?? NAV.find((n) => pathname.startsWith(n.to))?.section ?? "today";
  // Mirror it on <body> so pickers and menus (which open outside this page) match its colour.
  useEffect(() => {
    document.body.dataset["section"] = section;
    return () => {
      delete document.body.dataset["section"];
    };
  }, [section]);
  useEffect(() => {
    // Fetch every tab's code up front so the first tap switches without a pause.
    for (const n of NAV) void router.preloadRoute({ to: n.to }).catch(() => {});
    void navigator.storage?.persist?.().catch(() => {});
    // Keep other open tabs in sync.
    return subscribeDB(() => void qc.invalidateQueries({ queryKey: DB_KEY }));
  }, [qc, router]);

  return (
    <div data-section={section} className="min-h-screen pb-20 md:pb-0">
      <Splash />
      <HabitProof />
      <UpdateWatcher />
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link to="/today">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map(({ to, label, icon, section: s }) => (
              <Link
                key={to}
                to={to}
                className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{ className: "bg-accent !text-accent-foreground" }}
              >
                <NavIcon icon={icon} dot={s === "profile" && !!update} className="size-4" /> {label}
              </Link>
            ))}
          </nav>
          <ThemeToggle compact />
        </div>
        {pathname === "/today" && <TimeLeft />}
      </header>
      <main key={timeFormat} className="mx-auto max-w-3xl px-4 py-5">
        <Outlet />
      </main>
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {NAV.map(({ to, label, icon, section: s }) => (
            <Link
              key={to}
              to={to}
              className="flex flex-col items-center gap-0.5 py-2.5 text-[10.5px] font-medium text-muted-foreground"
              activeProps={{ className: "!text-primary" }}
            >
              <NavIcon icon={icon} dot={s === "profile" && !!update} className="size-5" /> {label}
            </Link>
          ))}
        </div>
      </nav>
      <ReminderWatcher />
      <Celebration />
      <Tour />
    </div>
  );
}

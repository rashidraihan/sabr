import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
  applyThemePref,
  readThemePref,
  readDarkTheme,
  subscribeTheme,
  type ThemePref,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

const OPTIONS: { id: ThemePref; icon: typeof Sun; label: string }[] = [
  { id: "light", icon: Sun, label: "Light" },
  { id: "dark", icon: Moon, label: "Dark" },
  { id: "system", icon: Monitor, label: "System" },
];

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const pref = useSyncExternalStore(subscribeTheme, readThemePref, () => "system");
  const dark = useSyncExternalStore(subscribeTheme, readDarkTheme, () => false);

  if (compact) {
    const next: ThemePref = dark ? "light" : "dark";
    const Icon = dark ? Sun : Moon;
    return (
      <Button
        variant="ghost"
        size="icon"
        type="button"
        aria-label={`Switch to ${next} mode`}
        onClick={() => applyThemePref(next)}
        className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Icon className="size-[18px]" />
      </Button>
    );
  }

  return (
    <div
      className="inline-flex rounded-full border bg-muted/50 p-1"
      role="radiogroup"
      aria-label="Theme"
    >
      {OPTIONS.map(({ id, icon: Icon, label }) => (
        <Button
          variant="ghost"
          key={id}
          type="button"
          role="radio"
          aria-checked={pref === id}
          onClick={() => applyThemePref(id)}
          className={cn(
            "inline-flex h-auto items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
            pref === id
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-3.5" /> {label}
        </Button>
      ))}
    </div>
  );
}

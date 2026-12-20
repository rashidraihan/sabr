// 12-hour or 24-hour clock. "auto" follows the phone's own setting.

export type TimeFormat = "auto" | "12" | "24";

export const TIME_FORMATS: { id: TimeFormat; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "12", label: "12-hour" },
  { id: "24", label: "24-hour" },
];

let pref: TimeFormat = "auto";

export const getTimeFormat = () => pref;
export const setTimeFormat = (p: TimeFormat | undefined) => {
  pref = p ?? "auto";
};

/** True when times should show on a 24-hour clock right now. */
export function uses24Hour(): boolean {
  if (pref === "24") return true;
  if (pref === "12") return false;
  try {
    const cycle = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions()
      .hourCycle;
    return cycle === "h23" || cycle === "h24";
  } catch {
    return false;
  }
}

/** Spread into toLocale*String options so the clock follows the setting. */
export function timeOpts(): Intl.DateTimeFormatOptions {
  return pref === "auto" ? {} : { hourCycle: pref === "24" ? "h23" : "h12" };
}

/** "8:00 AM" or "08:00", depending on the setting. */
export function formatClock(d: Date): string {
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...timeOpts() });
}

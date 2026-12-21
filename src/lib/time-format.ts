// 12-hour or 24-hour clock. "auto" follows the phone's own setting.

export type TimeFormat = "auto" | "12" | "24";

/** The choices shown in Profile. "auto" still exists for settings saved before it was removed. */
export const TIME_FORMATS: { id: "12" | "24"; label: string }[] = [
  { id: "12", label: "12-hour" },
  { id: "24", label: "24-hour" },
];

let pref: TimeFormat = "auto";

export const getTimeFormat = () => pref;
export const setTimeFormat = (p: TimeFormat | undefined) => {
  pref = p ?? "auto";
};

/** Whether the phone itself uses a 24-hour clock. */
export function deviceUses24Hour(): boolean {
  try {
    const cycle = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions()
      .hourCycle;
    return cycle === "h23" || cycle === "h24";
  } catch {
    return false;
  }
}

/** The clock actually in use: the saved choice, or the phone's own until one is picked. */
export function effectiveTimeFormat(p: TimeFormat | undefined = pref): "12" | "24" {
  if (p === "12" || p === "24") return p;
  return deviceUses24Hour() ? "24" : "12";
}

/** True when times should show on a 24-hour clock right now. */
export function uses24Hour(): boolean {
  return effectiveTimeFormat(pref) === "24";
}

/** Spread into toLocale*String options so the clock follows the setting. */
export function timeOpts(): Intl.DateTimeFormatOptions {
  return pref === "auto" ? {} : { hourCycle: pref === "24" ? "h23" : "h12" };
}

/** "8:00 AM" or "08:00", depending on the setting. */
export function formatClock(d: Date): string {
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", ...timeOpts() });
}

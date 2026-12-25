import { describe, expect, it } from "vitest";
import { dueMoment, dueOffsets, nextReminder, reminderTime } from "./reminders";
import { toDayKey } from "./stats";
import { setTimeFormat } from "./time-format";
import {
  CLEAR_WHEN,
  hasWhen,
  initialWhen,
  quickWhen,
  suggestionsFor,
  whenLabel,
  whenPatch,
} from "./when";

const now = new Date(2026, 11, 24, 19, 33); // Thu 24 Dec 2026, 19:33
const inDays = (n: number) => toDayKey(new Date(2026, 11, 24 + n));
const labels = (day: string, time: string | null = null) =>
  suggestionsFor(day, time, now).map((s) => s.label);

describe("suggestions for 'Remind me earlier'", () => {
  it("offer more choices the further away the due date is", () => {
    expect(labels(inDays(30))).toEqual(["1 day", "3 days", "1 week", "2 weeks", "3 weeks"]);
    expect(labels(inDays(10))).toEqual(["1 day", "3 days", "1 week"]);
    expect(labels(inDays(2))).toEqual(["1 day"]);
  });

  it("offer nothing when the due date is too close", () => {
    expect(labels(inDays(1))).toEqual([]);
    expect(labels(inDays(0))).toEqual([]);
  });

  it("count back from the task's own time when it has one", () => {
    // Due in 2 days at 08:00: "1 day before" is tomorrow 08:00, still ahead of 19:33 tonight.
    expect(labels(inDays(2), "08:00")).toEqual(["1 day"]);
    // Due tomorrow at 20:00: "1 day before" is tonight at 20:00, still 27 minutes ahead.
    expect(labels(inDays(1), "20:00")).toEqual(["1 day"]);
    // Due tomorrow at 19:00: that moment (tonight 19:00) has already passed.
    expect(labels(inDays(1), "19:00")).toEqual([]);
  });
});

describe("saving a date, a time and reminders", () => {
  it("with only a date: no reminder time and no alert", () => {
    const p = whenPatch({ day: inDays(5), time: null, offsets: [] }, now);
    expect(p).toMatchObject({
      due_date: inDays(5),
      due_time: null,
      reminder_at: null,
      remind_before: [],
    });
    expect(p.reminder_sent).toBe(false);
  });

  it("with a time: a reminder at exactly that moment", () => {
    const p = whenPatch({ day: inDays(5), time: "08:05", offsets: [] }, now);
    const at = new Date(p.reminder_at!);
    expect([at.getDate(), at.getHours(), at.getMinutes()]).toEqual([29, 8, 5]);
    expect(p.due_time).toBe("08:05");
    expect(p.reminder_sent).toBe(false);
  });

  it("a time that has already passed doesn't fire the moment it is saved", () => {
    const p = whenPatch({ day: inDays(0), time: "08:00", offsets: [] }, now);
    expect(p.reminder_sent).toBe(true);
  });

  it("keeps earlier reminders sorted, without repeats, and marks passed ones as done", () => {
    const p = whenPatch({ day: inDays(2), time: null, offsets: [24, 168, 24, 72] }, now);
    expect(p.remind_before).toEqual([168, 72, 24]);
    // 3 days and 1 week before a date 2 days away are already behind us; 1 day is ahead.
    expect(p.reminders_fired).toEqual([168, 72]);
  });

  it("clearing removes the date, the time and every reminder", () => {
    expect(CLEAR_WHEN).toMatchObject({
      due_date: null,
      due_time: null,
      reminder_at: null,
      remind_before: [],
    });
  });
});

describe("the due moment and reminders with a time of day", () => {
  it("is 9:00 without a time, and the task's time with one", () => {
    expect(dueMoment("2026-12-30").getHours()).toBe(9);
    const d = dueMoment("2026-12-30", "08:15");
    expect([d.getHours(), d.getMinutes()]).toEqual([8, 15]);
    expect(dueMoment("2026-12-30", "oops").getHours()).toBe(9);
  });

  it("counts earlier reminders back from that time", () => {
    const r = reminderTime("2026-12-30", 24, "08:15");
    expect([r.getDate(), r.getHours(), r.getMinutes()]).toEqual([29, 8, 15]);
  });

  it("fires and schedules using the task's time", () => {
    const task = {
      due_date: "2026-12-30",
      due_time: "08:15",
      remind_before: [24],
      reminders_fired: [] as number[],
      reminder_at: null,
      reminder_sent: false,
    };
    expect(dueOffsets(task, new Date(2026, 11, 29, 8, 14))).toEqual([]);
    expect(dueOffsets(task, new Date(2026, 11, 29, 8, 15))).toEqual([24]);
    expect(nextReminder(task, new Date(2026, 11, 24))?.getHours()).toBe(8);
  });
});

describe("older tasks inside the new pop-up", () => {
  it("a one-off reminder without a date becomes that day and time", () => {
    const r = new Date(2026, 11, 28, 7, 30).toISOString();
    const w = initialWhen({ due_date: null, reminder_at: r, remind_before: [] }, now);
    expect(w).toMatchObject({ day: "2026-12-28", time: "07:30" });
  });

  it("a one-off reminder on the same day supplies the time", () => {
    const r = new Date(2026, 11, 28, 7, 30).toISOString();
    expect(
      initialWhen({ due_date: "2026-12-28", reminder_at: r, remind_before: [] }, now).time,
    ).toBe("07:30");
  });

  it("a reminder on a different day doesn't change the task's own time", () => {
    const r = new Date(2026, 11, 26, 7, 30).toISOString();
    const w = initialWhen({ due_date: "2026-12-28", reminder_at: r, remind_before: [72, 24] }, now);
    expect(w.time).toBeNull();
    expect(w.offsets).toEqual([72, 24]);
  });

  it("a task with nothing set starts on today and has no 'when'", () => {
    const t = { due_date: null, reminder_at: null, remind_before: [] };
    expect(hasWhen(t)).toBe(false);
    expect(initialWhen(t, now).day).toBe("2026-12-24");
  });
});

describe("time shortcuts and the chip text", () => {
  it("In 15 min, In 30 min, In 1 hour and Tomorrow 7:00", () => {
    expect(quickWhen("15", now)).toEqual({ day: "2026-12-24", time: "19:48" });
    expect(quickWhen("30", now)).toEqual({ day: "2026-12-24", time: "20:03" });
    expect(quickWhen("60", now)).toEqual({ day: "2026-12-24", time: "20:33" });
    expect(quickWhen("tomorrow", now)).toEqual({ day: "2026-12-25", time: "07:00" });
  });

  it("a shortcut that crosses midnight lands on the next day", () => {
    expect(quickWhen("60", new Date(2026, 11, 24, 23, 40))).toEqual({
      day: "2026-12-25",
      time: "00:40",
    });
  });

  it("reads naturally in the chip, including the red Missed state", () => {
    setTimeFormat("24");
    expect(whenLabel("2026-12-24", null, "2026-12-24", false)).toBe("Today");
    expect(whenLabel("2026-12-24", "19:33", "2026-12-24", false)).toBe("Today · 19:33");
    expect(whenLabel("2026-12-21", "08:00", "2026-12-24", true)).toMatch(
      /^Missed · .*21.* · 08:00$/,
    );
    setTimeFormat("auto");
  });
});

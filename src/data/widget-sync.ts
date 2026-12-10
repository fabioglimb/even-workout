import { storageSetRaw } from "even-toolkit/storage";
import type { RoutinePlanEntry, SessionRecord, Workout, WorkoutScheduleEntry } from "../types/workout";
import { activeDays, currentStreak, dateKey, todayItems, weekStrip, weekStripGlyphs } from "../utils/habits";

/**
 * Writes the display-ready lines read by the Dashboard card manifest
 * (public/widget/manifest.json → config.*.source.localStorage).
 */
export interface WidgetInput {
  allWorkouts: Workout[];
  routinePlan: RoutinePlanEntry[];
  scheduleEntries: WorkoutScheduleEntry[];
  sessionHistory: SessionRecord[];
  checkIns: string[];
}

export function buildWidgetLines(input: WidgetInput, now = new Date()): Record<string, string> {
  const days = activeDays(input.sessionHistory, input.checkIns);
  const streak = currentStreak(days, now);
  const items = todayItems(input.allWorkouts, input.routinePlan, input.scheduleEntries, input.sessionHistory, now);
  const pending = items.find((i) => !i.done);

  let next: string;
  if (pending) {
    next = `Next ${pending.time}\n${pending.workout.title}\n${pending.workout.estimatedMinutes} min · ${pending.workout.exercises.length} moves`;
  } else if (items.length > 0) {
    next = `Today done ✓\n${items.length} of ${items.length} completed`;
  } else if (days.has(dateKey(now))) {
    next = "Trained today ✓";
  } else {
    next = "Nothing planned today.\nA 3 min Desk Break keeps the streak.";
  }

  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""; } catch { /* ignore */ }

  return {
    "erw.widget.date": dateKey(now),
    "erw.widget.tz": tz,
    "erw.widget.streak": streak === 0 ? "" : streak === 1 ? "1 day streak" : `${streak} days streak`,
    "erw.widget.next": next,
    "erw.widget.week": weekStripGlyphs(weekStrip(days, input.routinePlan, input.scheduleEntries, now)),
    "erw.widget.items": items.length
      ? items.slice(0, 6).map((i) => `${i.done ? "✓" : "○"} ${i.time}  ${i.workout.title}  ${i.workout.estimatedMinutes} min`).join("\n")
      : next,
  };
}

let last: Record<string, string> = {};

export function syncWidget(input: WidgetInput): void {
  const next = buildWidgetLines(input);
  for (const [key, value] of Object.entries(next)) {
    if (last[key] !== value) void storageSetRaw(key, value);
  }
  last = next;
}

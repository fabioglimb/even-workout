import type { RoutinePlanEntry, SessionRecord, Workout, WorkoutScheduleEntry } from "../types/workout";

/** Local-date key YYYY-MM-DD. */
export function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

/** Monday of the week containing `date`, at local midnight. */
export function startOfWeekMonday(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  const offset = (copy.getDay() + 6) % 7;
  return addDays(copy, -offset);
}

/** Days with at least one completed session or a manual check-in. */
export function activeDays(history: SessionRecord[], checkIns: string[]): Set<string> {
  const days = new Set(checkIns);
  for (const s of history) {
    const d = new Date(s.completedAt);
    if (!Number.isNaN(d.getTime())) days.add(dateKey(d));
  }
  return days;
}

/**
 * Consecutive active days ending today, or ending yesterday when today has no
 * activity yet (the streak is still alive until the day is over).
 */
export function currentStreak(days: Set<string>, now = new Date()): number {
  let cursor = new Date(now);
  if (!days.has(dateKey(cursor))) cursor = addDays(cursor, -1);
  let count = 0;
  while (days.has(dateKey(cursor))) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function bestStreak(days: Set<string>): number {
  const sorted = [...days].sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const key of sorted) {
    const [y, m, d] = key.split("-").map(Number);
    const date = new Date(y!, (m ?? 1) - 1, d ?? 1);
    run = prev && dateKey(addDays(prev, 1)) === key ? run + 1 : 1;
    best = Math.max(best, run);
    prev = date;
  }
  return best;
}

export type DayMark = "done" | "missed" | "today" | "planned" | "rest";

export interface WeekDay {
  key: string;
  /** 0 = Monday … 6 = Sunday */
  index: number;
  date: Date;
  mark: DayMark;
}

export function isPlannedOn(date: Date, plan: RoutinePlanEntry[], schedule: WorkoutScheduleEntry[]): boolean {
  const key = dateKey(date);
  return plan.some((p) => p.weekdays.includes(date.getDay())) || schedule.some((s) => s.scheduledFor === key);
}

/** Monday…Sunday of the current week with a mark for each day. */
export function weekStrip(
  days: Set<string>,
  plan: RoutinePlanEntry[],
  schedule: WorkoutScheduleEntry[],
  now = new Date(),
): WeekDay[] {
  const monday = startOfWeekMonday(now);
  const todayKey = dateKey(now);
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(monday, index);
    const key = dateKey(date);
    let mark: DayMark;
    if (days.has(key)) mark = "done";
    else if (key === todayKey) mark = "today";
    else if (key < todayKey) mark = isPlannedOn(date, plan, schedule) ? "missed" : "rest";
    else mark = isPlannedOn(date, plan, schedule) ? "planned" : "rest";
    return { key, index, date, mark };
  });
}

/** One glyph per day for the glasses: ■ done, □ missed/today pending, · rest/future. */
export function weekStripGlyphs(strip: WeekDay[]): string {
  const letters = ["M", "T", "W", "T", "F", "S", "S"];
  return strip
    .map((d) => {
      const glyph = d.mark === "done" ? "■" : d.mark === "missed" || d.mark === "today" ? "□" : "·";
      return `${letters[d.index]} ${glyph}`;
    })
    .join("  ");
}

export interface TodayItem {
  id: string;
  workout: Workout;
  time: string;
  source: "plan" | "calendar";
  done: boolean;
}

/** Routines and workouts planned for `now`'s date, with whether each was done today. */
export function todayItems(
  workouts: Workout[],
  plan: RoutinePlanEntry[],
  schedule: WorkoutScheduleEntry[],
  history: SessionRecord[],
  now = new Date(),
): TodayItem[] {
  const key = dateKey(now);
  const weekday = now.getDay();
  const doneToday = new Map<string, number>();
  for (const s of history) {
    const d = new Date(s.completedAt);
    if (dateKey(d) === key) doneToday.set(s.workoutId, (doneToday.get(s.workoutId) ?? 0) + 1);
  }
  const items: TodayItem[] = [];
  for (const p of plan) {
    if (!p.weekdays.includes(weekday)) continue;
    const workout = workouts.find((w) => w.id === p.workoutId);
    if (workout) items.push({ id: `plan:${p.id}`, workout, time: p.time, source: "plan", done: false });
  }
  for (const s of schedule) {
    if (s.scheduledFor !== key) continue;
    const workout = workouts.find((w) => w.id === s.workoutId);
    if (workout) items.push({ id: `cal:${s.id}`, workout, time: s.scheduledTime ?? "07:00", source: "calendar", done: false });
  }
  items.sort((a, b) => a.time.localeCompare(b.time));
  // Mark done in time order: two plan slots for the same workout need two sessions.
  for (const item of items) {
    const left = doneToday.get(item.workout.id) ?? 0;
    if (left > 0) {
      item.done = true;
      doneToday.set(item.workout.id, left - 1);
    }
  }
  return items;
}

export interface WeekSummary {
  sessions: number;
  minutes: number;
  sets: number;
  activeDays: number;
  plannedDays: number;
}

export function weekSummary(
  history: SessionRecord[],
  checkIns: string[],
  plan: RoutinePlanEntry[],
  schedule: WorkoutScheduleEntry[],
  now = new Date(),
): WeekSummary {
  const monday = startOfWeekMonday(now);
  const nextMonday = addDays(monday, 7);
  let sessions = 0;
  let seconds = 0;
  let sets = 0;
  for (const s of history) {
    const d = new Date(s.completedAt);
    if (d >= monday && d < nextMonday) {
      sessions += 1;
      seconds += s.durationSeconds;
      sets += s.setsCompleted;
    }
  }
  const strip = weekStrip(activeDays(history, checkIns), plan, schedule, now);
  return {
    sessions,
    minutes: Math.round(seconds / 60),
    sets,
    activeDays: strip.filter((d) => d.mark === "done").length,
    plannedDays: strip.filter((d) => isPlannedOn(d.date, plan, schedule)).length,
  };
}

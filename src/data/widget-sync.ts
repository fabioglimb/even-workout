import { storageSetRaw } from "even-toolkit/storage";
import type { RoutinePlanEntry, SessionRecord, Workout, WorkoutScheduleEntry } from "../types/workout";
import { activeDays, currentStreak, dateKey, todayItems, weekStrip, weekStripGlyphs } from "../utils/habits";
import { streakLabel, t, type AppLanguage } from "../utils/i18n";

/**
 * Writes the display-ready lines read by the Dashboard card manifest
 * (public/widget/manifest.json → config.*.source.localStorage).
 *
 * Besides today's lines, `erw.widget.ahead` holds the lines for the next
 * 6 days, so the card keeps showing the right plan after midnight even when
 * the app has not been opened.
 */
export interface WidgetInput {
  allWorkouts: Workout[];
  routinePlan: RoutinePlanEntry[];
  scheduleEntries: WorkoutScheduleEntry[];
  sessionHistory: SessionRecord[];
  checkIns: string[];
  language: AppLanguage;
}

interface DayLines {
  streak: string;
  next: string;
  week: string;
  items: string;
}

const AHEAD_DAYS = 6;

function linesFor(input: WidgetInput, day: Date, days: Set<string>): DayLines {
  const lang = input.language;
  const streak = currentStreak(days, day);
  const items = todayItems(input.allWorkouts, input.routinePlan, input.scheduleEntries, input.sessionHistory, day);
  const pending = items.find((i) => !i.done);

  let next: string;
  if (pending) {
    next = `${t("card.next", lang)} ${pending.time}\n${pending.workout.title}\n${pending.workout.estimatedMinutes} min · ${pending.workout.exercises.length} ${t("card.moves", lang)}`;
  } else if (items.length > 0) {
    next = `${t("card.todayDone", lang)} ✓\n${t("card.completed", lang).replace("{done}", String(items.length)).replace("{total}", String(items.length))}`;
  } else if (days.has(dateKey(day))) {
    next = `${t("card.trained", lang)} ✓`;
  } else {
    next = t("card.nothing", lang);
  }

  return {
    streak: streakLabel(streak, lang, false),
    next,
    week: weekStripGlyphs(weekStrip(days, input.routinePlan, input.scheduleEntries, day)),
    items: items.length
      ? items.slice(0, 6).map((i) => `${i.done ? "✓" : "○"} ${i.time}  ${i.workout.title}  ${i.workout.estimatedMinutes} min`).join("\n")
      : next,
  };
}

export function buildWidgetLines(input: WidgetInput, now = new Date()): Record<string, string> {
  const days = activeDays(input.sessionHistory, input.checkIns);
  const today = linesFor(input, now, days);

  // Next days: nothing is done yet, the streak survives only if today counts.
  const ahead: Array<{ d: string } & DayLines> = [];
  for (let i = 1; i <= AHEAD_DAYS; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
    const l = linesFor(input, day, days);
    ahead.push({ d: dateKey(day), ...l, items: l.items.split("\n").slice(0, 4).join("\n") });
  }

  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""; } catch { /* ignore */ }

  return {
    "erw.widget.date": dateKey(now),
    "erw.widget.tz": tz,
    "erw.widget.streak": today.streak,
    "erw.widget.next": today.next,
    "erw.widget.week": today.week,
    "erw.widget.items": today.items,
    "erw.widget.ahead": JSON.stringify(ahead),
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

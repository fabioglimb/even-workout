import { t, streakLabel } from '../../utils/i18n';
import { line } from 'even-toolkit/types';
import type { GlassScreen } from 'even-toolkit/glass-screen-router';
import { moveHighlight } from 'even-toolkit/glass-nav';
import { buildScrollableList } from 'even-toolkit/glass-display-builders';
import { truncate } from 'even-toolkit/text-utils';
import type { WorkoutSnapshot, WorkoutActions } from '../shared';
import type { Workout } from '../../types/workout';
import { isRoutine } from '../../data/routines';
import { activeDays, currentStreak, todayItems, weekStrip, weekStripGlyphs } from '../../utils/habits';

/**
 * Order workouts with favorites first. Array.sort is stable, so the relative
 * order within each group is preserved. Both display() and action() MUST use
 * this same ordering so the highlighted index maps to the same workout the
 * user sees — otherwise selecting a starred item opens the wrong workout.
 */
function sortByFavorite(snapshot: WorkoutSnapshot) {
  const favSet = new Set(snapshot.favoriteIds);
  const sorted = [...snapshot.allWorkouts].sort(
    (a, b) => (favSet.has(a.id) ? 0 : 1) - (favSet.has(b.id) ? 0 : 1),
  );
  return { favSet, sorted };
}

type HomeItem =
  | { kind: 'today'; workout: Workout; label: string }
  | { kind: 'workout'; workout: Workout; label: string };

/**
 * Home items: today's planned routines/workouts first (time · title · done),
 * then every workout with favorites first. display() and action() share this
 * list so the highlighted index always maps to what the user sees.
 */
function homeItems(snapshot: WorkoutSnapshot, now = new Date()): HomeItem[] {
  const today = todayItems(snapshot.allWorkouts, snapshot.routinePlan, snapshot.scheduleEntries, snapshot.sessionHistory, now);
  const { favSet, sorted } = sortByFavorite(snapshot);
  return [
    ...today.map((item): HomeItem => ({
      kind: 'today',
      workout: item.workout,
      label: `${item.done ? '\u2713' : '\u25CB'} ${item.time}  ${item.workout.title}  ${item.workout.estimatedMinutes} min`,
    })),
    ...sorted.map((w): HomeItem => {
      const tag = isRoutine(w) ? `${w.estimatedMinutes} min` : w.difficulty.slice(0, 3).toUpperCase();
      return { kind: 'workout', workout: w, label: `${favSet.has(w.id) ? '\u2605 ' : ''}${w.title}  [${tag}]` };
    }),
  ];
}

export const workoutListScreen: GlassScreen<WorkoutSnapshot, WorkoutActions> = {
  display(snapshot, nav) {
    const now = new Date();
    const days = activeDays(snapshot.sessionHistory, snapshot.checkIns);
    const streak = currentStreak(days, now);
    const weekday = now.toLocaleDateString(snapshot.language, { weekday: 'long' }).toUpperCase();
    const streakText = streakLabel(streak, snapshot.language);
    const header = line(truncate(`${t('glass.today', snapshot.language)}  ${weekday}   \u00B7   ${streakText}`, 54), 'normal');
    const week = line(weekStripGlyphs(weekStrip(days, snapshot.routinePlan, snapshot.scheduleEntries, now)), 'meta');
    const sep = line('', 'separator');
    const items = homeItems(snapshot, now);
    const menuLines = buildScrollableList({
      items,
      highlightedIndex: nav.highlightedIndex,
      maxVisible: 6,
      formatter: (item) => truncate(item.label, 54),
    });
    return { lines: [header, week, sep, ...menuLines] };
  },

  action(action, nav, snapshot, ctx) {
    const items = homeItems(snapshot);
    if (action.type === 'HIGHLIGHT_MOVE') {
      return { ...nav, highlightedIndex: moveHighlight(nav.highlightedIndex, action.direction, items.length - 1) };
    }
    if (action.type === 'SELECT_HIGHLIGHTED') {
      const item = items[nav.highlightedIndex];
      if (item) ctx.navigate(`/workout/${item.workout.id}`);
      return nav;
    }
    return nav;
  },
};

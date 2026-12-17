import type { GlassScreen } from 'even-toolkit/glass-screen-router';
import { moveHighlight } from 'even-toolkit/glass-nav';
import { buildScrollableList } from 'even-toolkit/glass-display-builders';
import { truncate } from 'even-toolkit/text-utils';
import { glassHeader } from 'even-toolkit/types';
import { t } from '../../utils/i18n';
import { isRoutine } from '../../data/routines';
import type { Workout } from '../../types/workout';
import { shortDay, type WorkoutSnapshot, type WorkoutActions } from '../shared';

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function describeDays(days: number[], snapshot: WorkoutSnapshot): string {
  const lang = snapshot.language;
  const set = new Set(days);
  if (set.size === 7) return t('routines.everyDay', lang);
  if (set.size === 5 && [1, 2, 3, 4, 5].every((d) => set.has(d))) return t('routines.weekdays', lang);
  return WEEK_ORDER.filter((d) => set.has(d)).map((d) => shortDay(d, lang)).join(' ');
}

/** Planned slots (time · title · days) first, then every built-in routine. */
function routineItems(snapshot: WorkoutSnapshot): { workout: Workout; label: string }[] {
  const byId = new Map(snapshot.allWorkouts.map((w) => [w.id, w]));
  const planned = [...snapshot.routinePlan]
    .sort((a, b) => a.time.localeCompare(b.time))
    .flatMap((p) => {
      const workout = byId.get(p.workoutId);
      return workout ? [{ workout, label: `${p.time}  ${workout.title}  · ${describeDays(p.weekdays, snapshot)}` }] : [];
    });
  const library = snapshot.allWorkouts
    .filter(isRoutine)
    .map((workout) => ({ workout, label: `${workout.title}  ${workout.estimatedMinutes} min` }));
  return [...planned, ...library];
}

export const routinesScreen: GlassScreen<WorkoutSnapshot, WorkoutActions> = {
  display(snapshot, nav) {
    const items = routineItems(snapshot);
    return {
      lines: [
        ...glassHeader(t('routines.title', snapshot.language).toUpperCase()),
        ...buildScrollableList({
          items,
          highlightedIndex: nav.highlightedIndex,
          maxVisible: 7,
          formatter: (item) => truncate(item.label, 54),
        }),
      ],
    };
  },

  action(action, nav, snapshot, ctx) {
    const items = routineItems(snapshot);
    if (action.type === 'HIGHLIGHT_MOVE') {
      return { ...nav, highlightedIndex: moveHighlight(nav.highlightedIndex, action.direction, Math.max(0, items.length - 1)) };
    }
    if (action.type === 'SELECT_HIGHLIGHTED') {
      const item = items[nav.highlightedIndex];
      if (item) ctx.navigate(`/workout/${item.workout.id}`);
      return nav;
    }
    if (action.type === 'GO_BACK') ctx.navigate('/');
    return nav;
  },
};

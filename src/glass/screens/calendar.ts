import type { GlassScreen } from 'even-toolkit/glass-screen-router';
import { moveHighlight } from 'even-toolkit/glass-nav';
import { buildScrollableContent, DEFAULT_CONTENT_SLOTS } from 'even-toolkit/glass-display-builders';
import { buildStaticActionBar } from 'even-toolkit/action-bar';
import { truncate } from 'even-toolkit/text-utils';
import { t } from '../../utils/i18n';
import { activeDays, dateKey, startOfWeekMonday } from '../../utils/habits';
import { shortDay, type WorkoutSnapshot, type WorkoutActions } from '../shared';

/** Monday…Sunday of this week: done mark, day, planned workouts. */
function calendarLines(snapshot: WorkoutSnapshot, now = new Date()): string[] {
  const done = activeDays(snapshot.sessionHistory, snapshot.checkIns);
  const titleOf = (id: string) => snapshot.allWorkouts.find((w) => w.id === id)?.title;
  const monday = startOfWeekMonday(now);
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    const key = dateKey(date);
    const planned = [
      ...snapshot.routinePlan.filter((p) => p.weekdays.includes(date.getDay())).map((p) => p.workoutId),
      ...snapshot.scheduleEntries.filter((s) => s.scheduledFor === key).map((s) => s.workoutId),
    ].map(titleOf).filter(Boolean);
    const day = `${shortDay(date.getDay(), snapshot.language)} ${date.getDate()}`;
    return truncate(`${done.has(key) ? '●' : '○'} ${day}  ${planned.join(', ')}`.trimEnd(), 54);
  });
}

const maxScroll = (snapshot: WorkoutSnapshot) => Math.max(0, calendarLines(snapshot).length - DEFAULT_CONTENT_SLOTS);

export const calendarScreen: GlassScreen<WorkoutSnapshot, WorkoutActions> = {
  display(snapshot, nav) {
    const lang = snapshot.language;
    return buildScrollableContent({
      title: t('calendar.title', lang).toUpperCase(),
      actionBar: buildStaticActionBar([t('glass.back', lang)], 0),
      contentLines: calendarLines(snapshot),
      scrollPos: nav.highlightedIndex,
    });
  },

  action(action, nav, snapshot, ctx) {
    if (action.type === 'HIGHLIGHT_MOVE') {
      return { ...nav, highlightedIndex: moveHighlight(nav.highlightedIndex, action.direction, maxScroll(snapshot)) };
    }
    if (action.type === 'GO_BACK') ctx.navigate('/');
    return nav;
  },
};

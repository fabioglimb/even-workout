import { createGlassScreenRouter } from 'even-toolkit/glass-screen-router';
import type { WorkoutSnapshot, WorkoutActions } from './shared';
import { workoutListScreen } from './screens/workout-list';
import { workoutDetailScreen, buildWorkoutDetailSplit } from './screens/workout-detail';
import { activeScreen, buildActiveSplit } from './screens/active';
import { completeScreen } from './screens/complete';
import { editorScreen } from './screens/editor';
import { historyScreen } from './screens/history';
import { routinesScreen } from './screens/routines';
import { calendarScreen } from './screens/calendar';
import { settingsScreen } from './screens/settings';
import type { GlassNavState, SplitData, StackData } from 'even-toolkit/types';
import { renderTextPageLines } from 'even-toolkit/types';

export type { WorkoutSnapshot, WorkoutActions };
export { workoutDetailLineCount } from './screens/workout-detail';
export { historyLineCount } from './screens/history';

export const { toDisplayData, onGlassAction } = createGlassScreenRouter<WorkoutSnapshot, WorkoutActions>({
  'workout-list': workoutListScreen,
  'workout-detail': workoutDetailScreen,
  'active': activeScreen,
  'complete': completeScreen,
  'editor': editorScreen,
  'history': historyScreen,
  'routines': routinesScreen,
  'calendar': calendarScreen,
  'settings': settingsScreen,
}, 'workout-list');

export function toSplitData(snapshot: WorkoutSnapshot, nav: GlassNavState): SplitData {
  switch (nav.screen) {
    case 'workout-detail':
      return buildWorkoutDetailSplit(snapshot, nav);
    case 'active':
      return buildActiveSplit(snapshot, nav);
    default:
      return { header: '', panes: ['', ''] };
  }
}

/**
 * Today home as stacked blocks with their own text brightness (SDK 0.0.14+):
 * weekday and streak, then the week strip dimmed, then today's routines and
 * workouts at full brightness. Older Even apps show all blocks at full brightness.
 */
export function toStackData(snapshot: WorkoutSnapshot, nav: GlassNavState): StackData {
  const { lines } = workoutListScreen.display(snapshot, nav);
  const [header, week, sep, ...list] = lines;
  return {
    blocks: [
      { text: renderTextPageLines(header ? [header] : []), height: 31, brightness: 3 },
      { text: renderTextPageLines([week, sep].filter((l): l is NonNullable<typeof l> => !!l)), height: 58, brightness: 1 },
      { text: renderTextPageLines(list), brightness: 4 },
    ],
  };
}

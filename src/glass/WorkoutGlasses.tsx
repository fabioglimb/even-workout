import { useCallback, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { useGlasses } from 'even-toolkit/useGlasses';
import { createScreenMapper, createIdExtractor } from 'even-toolkit/glass-router';
import { useWorkoutContext } from '../contexts/WorkoutContext';
import { toDisplayData, toSplitData, toStackData, onGlassAction, type WorkoutSnapshot } from './selectors';
import type { WorkoutActions } from './shared';
import { t } from '../utils/i18n';
import { dateKey } from '../utils/habits';

// Contextual menu item ids
const MENU_CHECK_IN = 1;
const MENU_SKIP_REST = 2;
const MENU_DONE = 3;
const MENU_TIMER = 4;
const MENU_NOTE = 5;
const MENU_VIEW = 6;
const MENU_END = 7;

// Every sidebar section of the phone app, in sidebar order, offered in every menu.
const SECTIONS = [
  { id: 8, label: 'nav.workouts', path: '/', screen: 'workout-list' },
  { id: 9, label: 'routines.title', path: '/routines', screen: 'routines' },
  { id: 10, label: 'calendar.title', path: '/calendar', screen: 'calendar' },
  { id: 11, label: 'nav.history', path: '/history', screen: 'history' },
  { id: 12, label: 'settings.title', path: '/settings', screen: 'settings' },
];

const deriveScreen = createScreenMapper([
  { pattern: '/', screen: 'workout-list' },
  { pattern: /^\/editor(\/|$)/, screen: 'editor' },
  { pattern: '/history', screen: 'history' },
  { pattern: '/routines', screen: 'routines' },
  { pattern: '/calendar', screen: 'calendar' },
  { pattern: '/settings', screen: 'settings' },
  { pattern: /^\/workout\/[^/]+\/active$/, screen: 'active' },
  { pattern: /^\/workout\/[^/]+\/complete$/, screen: 'complete' },
  { pattern: /^\/workout\/[^/]+$/, screen: 'workout-detail' },
], 'workout-list');

const extractWorkoutId = createIdExtractor(/^\/workout\/([^/]+)/);

export function WorkoutGlasses() {
  const {
    activeState,
    selectedWorkout,
    allWorkouts,
    sessionHistory,
    startWorkout,
    completeSet,
    skipRest,
    finishWorkout,
    startExerciseTimer,
    pauseExerciseTimer,
    pendingExit,
    requestExit,
    cancelExit,
    notesVisible,
    toggleNotes,
    language,
    favoriteIds,
    smartViewConfig,
    glassViewMode,
    toggleViewMode,
    routinePlan,
    scheduleEntries,
    checkIns,
    toggleCheckIn,
    allWorkouts: workoutsForMenu,
  } = useWorkoutContext();
  const navigate = useNavigate();
  const location = useLocation();

  // Derive selected workout from URL (like kitchen), not from activeState
  const currentWorkoutId = extractWorkoutId(location.pathname);
  const urlWorkout = currentWorkoutId
    ? allWorkouts.find((w) => w.id === currentWorkoutId) ?? null
    : null;

  const snapshotRef = useMemo(() => ({
    current: null as WorkoutSnapshot | null,
  }), []);

  const snapshot: WorkoutSnapshot = {
    activeState,
    selectedWorkout: urlWorkout ?? selectedWorkout,
    allWorkouts,
    sessionHistory,
    flashPhase: false,
    language,
    favoriteIds,
    pendingExit,
    notesVisible,
    smartView: smartViewConfig,
    glassViewMode,
    routinePlan,
    scheduleEntries,
    checkIns,
  };
  snapshotRef.current = snapshot;

  const getSnapshot = useCallback(() => snapshotRef.current!, [snapshotRef]);

  // Build context with side effects for screen action handlers
  const ctxRef = useRef<WorkoutActions>({
    navigate,
    startWorkout,
    completeSet,
    skipRest,
    finishWorkout,
    startExerciseTimer,
    pauseExerciseTimer,
    requestExit,
    cancelExit,
    toggleNotes,
    toggleViewMode,
  });
  ctxRef.current = { navigate, startWorkout, completeSet, skipRest, finishWorkout, startExerciseTimer, pauseExerciseTimer, requestExit, cancelExit, toggleNotes, toggleViewMode };

  // Wrap the router's onGlassAction to inject context
  const lastActionAtRef = useRef(0);
  const handleGlassAction = useCallback(
    (action: Parameters<typeof onGlassAction>[0], nav: Parameters<typeof onGlassAction>[1], snap: WorkoutSnapshot) => {
      lastActionAtRef.current = Date.now();
      return onGlassAction(action, nav, snap, ctxRef.current);
    },
    [],
  );

  useGlasses({
    getSnapshot,
    toDisplayData,
    toSplit: toSplitData,
    toStack: toStackData,
    onGlassAction: handleGlassAction,
    // Long press during a workout = Set done (or Skip rest while resting).
    // Same actions as the contextual menu. A long press right after a tap is
    // the menu gesture (tap then long press), so it is ignored.
    onLongPress: (press, nav, snap) => {
      if (press.phase !== 'start' || nav.screen !== 'active') return nav;
      if (Date.now() - lastActionAtRef.current < 700) return nav;
      const state = snap.activeState;
      if (!state || snap.pendingExit || state.completedSets >= state.totalSets) return nav;
      if (state.phase === 'rest') ctxRef.current.skipRest();
      else ctxRef.current.completeSet();
      return nav;
    },
    deriveScreen,
    appName: 'ER WORKOUT',
    headerClock: true,
    // Contextual menu (SDK 0.0.14+): the same actions as the on-screen buttons,
    // reachable without scrolling through the action bar mid-set.
    menu: (screen, snap) => {
      const lang = snap.language;
      const sections = SECTIONS.filter((s) => s.screen !== screen).map((s) => ({ id: s.id, label: t(s.label, lang) }));
      if (screen === 'workout-list') {
        const today = dateKey(new Date());
        return [{ id: MENU_CHECK_IN, label: snap.checkIns.includes(today) ? t('glass.menuUndoCheckIn', lang) : t('glass.menuCheckIn', lang) }, ...sections];
      }
      if (screen !== 'active' || !snap.activeState || snap.pendingExit) return sections;
      const state = snap.activeState;
      if (state.completedSets >= state.totalSets) return sections;
      const workout = workoutsForMenu.find((w) => w.id === state.workoutId);
      const exercise = workout?.exercises[state.exerciseIndex];
      const items: { id: number; label: string }[] = [];
      if (state.phase === 'rest') {
        items.push({ id: MENU_SKIP_REST, label: t('glass.skipRest', lang) });
      } else {
        if (exercise?.durationSeconds != null) {
          items.push({ id: MENU_TIMER, label: state.exerciseRunning ? t('glass.pause', lang) : t('glass.start', lang) });
        }
        items.push({ id: MENU_DONE, label: t('glass.menuSetDone', lang) });
        if (exercise?.notes) items.push({ id: MENU_NOTE, label: t('glass.note', lang) });
      }
      if (snap.smartView.enabled) {
        items.push({ id: MENU_VIEW, label: snap.glassViewMode === 'smart' ? t('glass.full', lang) : t('glass.smart', lang) });
      }
      items.push({ id: MENU_END, label: t('glass.menuEndWorkout', lang) });
      return [...items, ...sections];
    },
    onMenuItem: (id, nav, snap) => {
      const a = ctxRef.current;
      if (id === MENU_CHECK_IN) toggleCheckIn();
      if (id === MENU_SKIP_REST) a.skipRest();
      if (id === MENU_DONE) a.completeSet();
      if (id === MENU_TIMER) (snap.activeState?.exerciseRunning ? a.pauseExerciseTimer : a.startExerciseTimer)();
      if (id === MENU_NOTE) a.toggleNotes();
      if (id === MENU_VIEW) a.toggleViewMode();
      const section = SECTIONS.find((s) => s.id === id);
      if (section) navigate(section.path);
      if (id === MENU_END) {
        a.requestExit();
        return { ...nav, highlightedIndex: 0 };
      }
      return nav;
    },
    getPageMode: (screen) => {
      if (screen === 'workout-list') return 'stack';
      if (screen === 'workout-detail' || screen === 'active') return 'split';
      return 'text';
    },
  });

  return null;
}

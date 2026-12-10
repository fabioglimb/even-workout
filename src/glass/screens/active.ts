import { activeDays, currentStreak, dateKey } from '../../utils/habits';
import type { GlassScreen } from 'even-toolkit/glass-screen-router';
import { line, glassHeader } from 'even-toolkit/types';
import type { SplitData } from 'even-toolkit/types';
import { renderTimerLines } from 'even-toolkit/timer-display';
import { buildActionBar } from 'even-toolkit/action-bar';
import { buildStaticActionBar } from 'even-toolkit/action-bar';
import { truncate } from 'even-toolkit/text-utils';
import { moveHighlight, clampIndex } from 'even-toolkit/glass-nav';
import type { ActiveWorkoutState, Workout, SmartViewConfig } from '../../types/workout';
import type { AppLanguage } from '../../utils/i18n';
import { t } from '../../utils/i18n';
import { getSetWeight } from '../../utils/weight';
import type { WorkoutSnapshot, WorkoutActions } from '../shared';
import { buildPaneText, buildSplitHeader, formatDuration } from '../shared';

const ACTIVE_LEFT_WIDTH = 17;
const ACTIVE_RIGHT_WIDTH = 30;
// headerHeight fits 2 lines (title + separator); the default 56px clipped the
// 2nd line and triggered a vertical scroll indicator on the right.
const ACTIVE_LAYOUT = { leftWidth: 240, headerHeight: 72 };
const REST_LEFT_WIDTH = ACTIVE_LEFT_WIDTH;
const REST_RIGHT_WIDTH = ACTIVE_RIGHT_WIDTH;
const REST_LAYOUT = ACTIVE_LAYOUT;

// Exit-confirmation buttons. Cancel is first so the default highlight (and an
// accidental immediate select) backs out rather than discards the workout.
function getExitButtons(lang: AppLanguage): string[] {
  return [t('glass.cancel', lang), t('glass.exitConfirm', lang)];
}

function getActiveButtons(state: ActiveWorkoutState, workout: Workout, lang: AppLanguage, smartView?: SmartViewConfig, viewMode?: 'full' | 'smart'): string[] {
  if (state.phase === 'rest') return [t('glass.skipRest', lang)];
  const exercise = workout.exercises[state.exerciseIndex];
  const noteBtn = exercise?.notes ? [t('glass.note', lang)] : [];
  const viewBtn = smartView?.enabled ? [viewMode === 'smart' ? t('glass.full', lang) : t('glass.smart', lang)] : [];
  if (exercise?.durationSeconds != null) {
    const toggle = state.exerciseRunning ? t('glass.pause', lang) : t('glass.start', lang);
    return [toggle, t('glass.done', lang), t('glass.skip', lang), ...noteBtn, ...viewBtn];
  }
  return [t('glass.done', lang), t('glass.skip', lang), ...noteBtn, ...viewBtn];
}

function completeDisplay(state: ActiveWorkoutState, lang: AppLanguage) {
  const elapsed = formatDuration((state.finishedAt ?? Date.now()) - state.startedAt);
  return {
    lines: [
      ...glassHeader(t('glass.complete', lang), buildStaticActionBar([t('glass.finishWorkout', lang)], 0)),
      line(t('glass.allSetsComplete', lang), 'meta'),
      line('', 'normal'),
      line(t('glass.greatWork', lang), 'normal'),
      line('', 'normal'),
      line(`${t('glass.duration', lang)}: ${elapsed}`, 'meta'),
      line(`${t('glass.sets', lang)}: ${state.completedSets}/${state.totalSets}`, 'meta'),
    ],
  };
}

function formatExercisePrescription(exercise: Workout['exercises'][0], lang: AppLanguage): string {
  const base = exercise.reps !== null ? `${exercise.reps} ${t('glass.reps', lang)}` : `${exercise.durationSeconds}s`;
  return exercise.unilateral ? `${base} L/R` : base;
}

function withSpacerRows(lines: string[]): string[] {
  return lines.flatMap((line, index) => index < lines.length - 1 ? [line, ''] : [line]);
}

function buildExerciseLeftLines(state: ActiveWorkoutState, workout: Workout, lang: AppLanguage, smartView?: SmartViewConfig, viewMode?: 'full' | 'smart'): string[] {
  const exercise = workout.exercises[state.exerciseIndex];
  if (!exercise) return [];

  const isTimed = exercise.durationSeconds != null;
  const weight = getSetWeight(exercise, state.currentSet - 1);
  const isSmart = smartView?.enabled && viewMode === 'smart';
  const fields = smartView?.fields ?? [];

  const lines: string[] = [];
  if (!isSmart || fields.includes('sets')) lines.push(`• ${t('glass.set', lang)} ${state.currentSet}/${exercise.sets}`);
  if (!isSmart || fields.includes('reps')) {
    if (!isTimed) lines.push(`• ${formatExercisePrescription(exercise, lang)}`);
  }
  if ((!isSmart || fields.includes('weight')) && weight !== null) lines.push(`• ${weight}kg`);
  if (!isSmart || fields.includes('rest')) lines.push(`• REST ${exercise.restSeconds}s`);

  return withSpacerRows(lines.filter(Boolean));
}

function buildExerciseRightLines(state: ActiveWorkoutState, workout: Workout, lang: AppLanguage, smartView?: SmartViewConfig, viewMode?: 'full' | 'smart'): string[] {
  const exercise = workout.exercises[state.exerciseIndex];
  const nextExercise = workout.exercises[state.exerciseIndex + 1] ?? null;
  if (!exercise) return [];

  const isSmart = smartView?.enabled && viewMode === 'smart';
  const fields = smartView?.fields ?? [];

  // Timed exercises: timer always shows (it's the core interaction).
  if (exercise.durationSeconds != null) {
    const sideLabel = state.exerciseSide ? (state.exerciseSide === 'left' ? '  L' : '  R') : '';
    return [
      `◆ ${t('glass.timer', lang)}${sideLabel}`,
      '',
      ...renderTimerLines({
        running: state.exerciseRunning,
        remaining: state.exerciseRemaining ?? exercise.durationSeconds,
        total: exercise.durationSeconds,
      }, 14, ACTIVE_RIGHT_WIDTH),
    ];
  }

  const lines: string[] = [];
  if (!isSmart || fields.includes('progress')) lines.push(`◆ ${t('glass.progress', lang)} ${state.completedSets}/${state.totalSets}`);
  if (!isSmart || fields.includes('exerciseNum')) lines.push(`◆ EX ${state.exerciseIndex + 1}/${workout.exercises.length}`);
  if (!isSmart || fields.includes('nextExercise')) lines.push(nextExercise ? `▶ NEXT ${nextExercise.name}` : `▶ LAST ${exercise.name}`);

  return withSpacerRows(lines);
}

function buildRestLeftLines(state: ActiveWorkoutState, workout: Workout, lang: AppLanguage, smartView?: SmartViewConfig, viewMode?: 'full' | 'smart'): string[] {
  const exercise = workout.exercises[state.exerciseIndex];
  if (!exercise) return [];
  const isLastSet = state.currentSet >= exercise.sets;
  const nextSet = isLastSet ? 1 : state.currentSet + 1;
  const nextExercise = isLastSet ? workout.exercises[state.exerciseIndex + 1] ?? null : exercise;
  const nextTotal = nextExercise?.sets ?? exercise.sets;

  const isSmart = smartView?.enabled && viewMode === 'smart';
  const fields = smartView?.fields ?? [];

  const lines: string[] = [];
  if (!isSmart || fields.includes('progress')) lines.push(`• ${t('glass.progress', lang)} ${state.completedSets}/${state.totalSets}`);
  if (!isSmart || fields.includes('sets')) lines.push(`• ${t('glass.set', lang)} ${nextSet}/${nextTotal}`);
  if (!isSmart || fields.includes('rest')) lines.push(`• ${exercise.restSeconds}s`);

  return withSpacerRows(lines);
}

function buildRestRightLines(state: ActiveWorkoutState, workout: Workout, lang: AppLanguage, smartView?: SmartViewConfig, viewMode?: 'full' | 'smart'): string[] {
  const exercise = workout.exercises[state.exerciseIndex];
  const isLastSet = (exercise?.sets ?? 0) > 0 && state.currentSet >= (exercise?.sets ?? 0);
  const nextExercise = isLastSet ? workout.exercises[state.exerciseIndex + 1] ?? null : exercise;
  const restTotal = exercise?.restSeconds ?? 30;

  const isSmart = smartView?.enabled && viewMode === 'smart';
  const fields = smartView?.fields ?? [];

  const lines: string[] = [
    `◆ ${t('glass.rest', lang)}`,
    '',
    ...renderTimerLines({
      running: true,
      remaining: state.restRemaining,
      total: restTotal,
    }, 14, REST_RIGHT_WIDTH),
  ];
  if (!isSmart || fields.includes('nextExercise')) {
    lines.push('');
    lines.push(nextExercise ? `▶ NEXT ${nextExercise.name}` : '');
  }
  return lines;
}

/** Streak including today, as it will be once this session is saved. */
function streakAfterToday(snapshot: WorkoutSnapshot): number {
  const days = activeDays(snapshot.sessionHistory, snapshot.checkIns);
  days.add(dateKey(new Date()));
  return currentStreak(days);
}

export function buildActiveSplit(snapshot: WorkoutSnapshot, nav: { highlightedIndex: number }): SplitData {
  if (!snapshot.activeState || !snapshot.selectedWorkout) {
    return { header: buildSplitHeader('Workout'), panes: ['', ''] };
  }

  const state = snapshot.activeState;
  const workout = snapshot.selectedWorkout;
  const lang = snapshot.language;

  if (state.completedSets >= state.totalSets) {
    return {
      header: buildSplitHeader(t('glass.complete', lang), buildStaticActionBar([t('glass.finishWorkout', lang)], 0)),
      panes: [
        buildPaneText([
          t('glass.allSetsComplete', lang),
          '',
          t('glass.greatWork', lang),
          '',
          streakAfterToday(snapshot) === 1 ? '\u25A0 1 day streak' : `\u25A0 ${streakAfterToday(snapshot)} days streak`,
        ], ACTIVE_LEFT_WIDTH, 0),
        buildPaneText([
          `◆ ${t('glass.duration', lang).toUpperCase()}`,
          formatDuration((state.finishedAt ?? Date.now()) - state.startedAt),
          '',
          `◆ ${state.completedSets}/${state.totalSets}`,
          t('glass.sets', lang),
        ], ACTIVE_RIGHT_WIDTH, 0),
      ],
      layout: ACTIVE_LAYOUT,
    };
  }

  // Exit confirmation (double-tap/back during an active workout).
  if (snapshot.pendingExit) {
    const exitButtons = getExitButtons(lang);
    const exitIdx = clampIndex(nav.highlightedIndex, exitButtons.length);
    return {
      header: buildSplitHeader(t('glass.exitTitle', lang), buildActionBar(exitButtons, exitIdx, null, snapshot.flashPhase), false),
      panes: [
        buildPaneText([t('glass.exitDesc', lang)], ACTIVE_LEFT_WIDTH, 0),
        buildPaneText([`◆ ${state.completedSets}/${state.totalSets}`, t('glass.sets', lang)], ACTIVE_RIGHT_WIDTH, 0),
      ],
      layout: ACTIVE_LAYOUT,
    };
  }

  const exercise = workout.exercises[state.exerciseIndex];
  const sv = snapshot.smartView;
  const vm = snapshot.glassViewMode;
  const buttons = getActiveButtons(state, workout, lang, sv, vm);
  const selectedButtonIndex = clampIndex(nav.highlightedIndex, buttons.length);
  const activeLabel = sv?.enabled ? (vm === 'smart' ? '◇' : null) : null;
  const actionBar = buildActionBar(buttons, selectedButtonIndex, activeLabel, snapshot.flashPhase);
  const header = buildSplitHeader(exercise?.name ?? '', actionBar, false);

  // Notes view: show the exercise's note instead of the exercise panes.
  if (snapshot.notesVisible && exercise?.notes) {
    return {
      header,
      panes: [
        buildPaneText([exercise.notes], ACTIVE_LEFT_WIDTH, 0),
        buildPaneText([`◆ ${t('glass.note', lang)}`], ACTIVE_RIGHT_WIDTH, 0),
      ],
      layout: ACTIVE_LAYOUT,
    };
  }

  if (state.phase === 'rest') {
    return {
      header,
      panes: [
        buildPaneText(buildRestLeftLines(state, workout, lang, sv, vm), REST_LEFT_WIDTH, 0),
        buildPaneText(buildRestRightLines(state, workout, lang, sv, vm), REST_RIGHT_WIDTH, 0),
      ],
      layout: REST_LAYOUT,
    };
  }

  return {
    header,
    panes: [
      buildPaneText(buildExerciseLeftLines(state, workout, lang, sv, vm), ACTIVE_LEFT_WIDTH, 0),
      buildPaneText(buildExerciseRightLines(state, workout, lang, sv, vm), ACTIVE_RIGHT_WIDTH, 0),
    ],
    layout: ACTIVE_LAYOUT,
  };
}

export const activeScreen: GlassScreen<WorkoutSnapshot, WorkoutActions> = {
  display(snapshot, nav) {
    if (!snapshot.activeState || !snapshot.selectedWorkout) return { lines: [] };
    const state = snapshot.activeState;
    const workout = snapshot.selectedWorkout;
    const lang = snapshot.language;

    if (state.completedSets >= state.totalSets) {
      return completeDisplay(state, lang);
    }

    if (snapshot.pendingExit) {
      const exitButtons = getExitButtons(lang);
      const exitIdx = clampIndex(nav.highlightedIndex, exitButtons.length);
      return {
        lines: [
          ...glassHeader(t('glass.exitTitle', lang), buildActionBar(exitButtons, exitIdx, null, snapshot.flashPhase)),
          line(t('glass.exitDesc', lang), 'normal'),
        ],
      };
    }

    const exercise = workout.exercises[state.exerciseIndex];
    const sv = snapshot.smartView;
    const vm = snapshot.glassViewMode;
    const buttons = getActiveButtons(state, workout, lang, sv, vm);
    const btnIdx = clampIndex(nav.highlightedIndex, buttons.length);
    const activeLabel = sv?.enabled ? (vm === 'smart' ? '◇' : null) : null;
    const actionBar = buildActionBar(buttons, btnIdx, activeLabel, snapshot.flashPhase);
    const lines = [...glassHeader(exercise?.name ?? '', actionBar)];

    if (snapshot.notesVisible && exercise?.notes) {
      lines.push(line(t('glass.note', lang), 'meta'));
      lines.push(line('', 'normal'));
      lines.push(line(exercise.notes, 'normal'));
      return { lines };
    }

    if (state.phase === 'rest') {
      const restTotal = exercise?.restSeconds ?? 30;
      const timerLines = renderTimerLines({
        running: true,
        remaining: state.restRemaining,
        total: restTotal,
      });
      lines.push(line(t('glass.rest', lang), 'normal'));
      lines.push(line('', 'normal'));
      for (const tl of timerLines) {
        lines.push(line(tl, 'normal'));
      }
    } else if (exercise?.durationSeconds != null) {
      const sideLabel = state.exerciseSide ? (state.exerciseSide === 'left' ? '  L' : '  R') : '';
      lines.push(line(`${t('glass.set', lang)} ${state.currentSet}/${exercise.sets}${sideLabel}`, 'normal'));
      lines.push(line('', 'normal'));
      const timerLines = renderTimerLines({
        running: state.exerciseRunning,
        remaining: state.exerciseRemaining ?? exercise.durationSeconds,
        total: exercise.durationSeconds,
      });
      for (const tl of timerLines) {
        lines.push(line(tl, 'normal'));
      }
    } else {
      const rep = `${exercise?.reps} ${t('glass.reps', lang)}`;
      lines.push(line(`${t('glass.set', lang)} ${state.currentSet}/${exercise?.sets}  ${rep}`, 'normal'));
    }

    lines.push(line('', 'normal'));
    lines.push(line(`${t('glass.progress', lang)}: ${state.completedSets}/${state.totalSets} ${t('glass.sets', lang)}`, 'meta'));
    return { lines };
  },

  action(action, nav, snapshot, ctx) {
    if (!snapshot.activeState || !snapshot.selectedWorkout) return nav;
    const state = snapshot.activeState;
    const workout = snapshot.selectedWorkout;
    const lang = snapshot.language;

    if (state.completedSets >= state.totalSets) {
      if (action.type === 'SELECT_HIGHLIGHTED' || action.type === 'GO_BACK') {
        ctx.finishWorkout();
        ctx.navigate('/');
        return nav;
      }
      return nav;
    }

    // Exit-confirmation mode: a back/double-tap during the workout shows a
    // confirm view rather than discarding progress immediately.
    if (snapshot.pendingExit) {
      const exitButtons = getExitButtons(lang);
      if (action.type === 'HIGHLIGHT_MOVE') {
        const idx = clampIndex(nav.highlightedIndex, exitButtons.length);
        return { ...nav, highlightedIndex: moveHighlight(idx, action.direction, exitButtons.length - 1) };
      }
      if (action.type === 'SELECT_HIGHLIGHTED') {
        const selected = exitButtons[clampIndex(nav.highlightedIndex, exitButtons.length)];
        if (selected === t('glass.exitConfirm', lang)) {
          ctx.finishWorkout();
          ctx.navigate(`/workout/${workout.id}`);
          return { ...nav, highlightedIndex: 0 };
        }
        ctx.cancelExit();
        return { ...nav, highlightedIndex: 0 };
      }
      if (action.type === 'GO_BACK') {
        ctx.cancelExit();
        return { ...nav, highlightedIndex: 0 };
      }
      return nav;
    }

    const sv = snapshot.smartView;
    const vm = snapshot.glassViewMode;
    const buttons = getActiveButtons(state, workout, lang, sv, vm);

    if (action.type === 'HIGHLIGHT_MOVE') {
      const btnIdx = clampIndex(nav.highlightedIndex, buttons.length);
      return { ...nav, highlightedIndex: moveHighlight(btnIdx, action.direction, buttons.length - 1) };
    }
    if (action.type === 'SELECT_HIGHLIGHTED') {
      const btnIdx = clampIndex(nav.highlightedIndex, buttons.length);
      const selected = buttons[btnIdx];
      if (selected === t('glass.start', lang)) {
        ctx.startExerciseTimer();
        return nav;
      }
      if (selected === t('glass.pause', lang)) {
        ctx.pauseExerciseTimer();
        return nav;
      }
      if (selected === t('glass.done', lang)) {
        ctx.completeSet();
        return nav;
      }
      if (selected === t('glass.skip', lang)) {
        ctx.completeSet();
        return nav;
      }
      if (selected === t('glass.skipRest', lang)) {
        ctx.skipRest();
        return nav;
      }
      if (selected === t('glass.note', lang)) {
        ctx.toggleNotes();
        return nav;
      }
      if (selected === t('glass.smart', lang) || selected === t('glass.full', lang)) {
        ctx.toggleViewMode();
        return nav;
      }
      return nav;
    }
    if (action.type === 'GO_BACK') {
      // While the note is open, a back/double-tap just closes it.
      if (snapshot.notesVisible) {
        ctx.toggleNotes();
        return nav;
      }
      // Don't discard the workout on the first back — ask for confirmation.
      ctx.requestExit();
      return { ...nav, highlightedIndex: 0 };
    }
    return nav;
  },
};

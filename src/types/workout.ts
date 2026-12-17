export type { AppLanguage } from '../utils/i18n';
export { APP_LANGUAGES } from '../utils/i18n';

export interface Workout {
  id: string;
  title: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedMinutes: number;
  target: string;
  exercises: Exercise[];
  /** Optional cover photo (data URL), shown on the phone app. */
  image?: string;
  /** Built-in short routine from the routine library (not stored with custom workouts). */
  kind?: 'routine';
}

export interface Exercise {
  name: string;
  sets: number;
  reps: number | null;
  durationSeconds: number | null;
  weightKg?: number | null;
  /** Optional per-set weight overrides. Falls back to `weightKg` when entry is missing. */
  setWeightsKg?: (number | null)[];
  restSeconds: number;
  /** Free-text coaching notes shown during the workout. */
  notes?: string;
  /** Unilateral (per-side) exercise. For timed exercises the timer runs left then right. */
  unilateral?: boolean;
  /** @deprecated single image — kept for backward compat; use `images`. */
  image?: string;
  /** Downscaled images (data URLs) shown on the phone app. Not rendered on glasses. */
  images?: string[];
}

export interface SessionRecord {
  id: string;
  workoutId: string;
  workoutTitle: string;
  completedAt: string;
  durationSeconds: number;
  exercisesCompleted: number;
  totalExercises: number;
  setsCompleted: number;
  totalSets: number;
}

export interface WorkoutScheduleEntry {
  id: string;
  workoutId: string;
  scheduledFor: string;
  scheduledTime?: string;
}

/** A recurring slot in the weekly plan: this workout or routine on these weekdays at this time. */
export interface RoutinePlanEntry {
  id: string;
  workoutId: string;
  /** 0 = Sunday … 6 = Saturday (Date.getDay()). */
  weekdays: number[];
  /** HH:MM, local time. */
  time: string;
}

export type SmartViewField = 'sets' | 'reps' | 'weight' | 'rest' | 'progress' | 'exerciseNum' | 'nextExercise';

export interface SmartViewConfig {
  enabled: boolean;
  defaultMode: 'full' | 'smart';
  fields: SmartViewField[];
}

export const DEFAULT_SMART_VIEW: SmartViewConfig = {
  enabled: false,
  defaultMode: 'full',
  fields: ['sets', 'reps', 'weight'],
};

export const ALL_SMART_VIEW_FIELDS: SmartViewField[] = ['sets', 'reps', 'weight', 'rest', 'progress', 'exerciseNum', 'nextExercise'];

export type WorkoutPhase = "exercise" | "rest";

export interface ActiveWorkoutState {
  workoutId: string;
  exerciseIndex: number;
  currentSet: number;
  phase: WorkoutPhase;
  restRemaining: number;
  /** Seconds left for the current timed exercise. `null` for rep-based exercises. */
  exerciseRemaining: number | null;
  /** True while the exercise countdown is actively ticking. */
  exerciseRunning: boolean;
  /** For unilateral timed exercises: the side currently being timed. `null` otherwise. */
  exerciseSide: "left" | "right" | null;
  startedAt: number;
  finishedAt: number | null;
  completedSets: number;
  totalSets: number;
}

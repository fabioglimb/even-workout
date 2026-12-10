import type { Workout } from "../types/workout";

/**
 * Built-in short routines: a few minutes, no equipment, for home or the desk.
 * They live in code (not in custom-workout storage) so every user gets them and
 * future updates can add more. Ids are stable: plans and history refer to them.
 */
export const routineLibrary: Workout[] = [
  {
    id: "routine-morning-mobility",
    kind: "routine",
    title: "Morning Mobility",
    difficulty: "beginner",
    estimatedMinutes: 5,
    target: "Full body mobility",
    exercises: [
      { name: "Cat-Cow", sets: 1, reps: null, durationSeconds: 40, restSeconds: 10 },
      { name: "World's Greatest Stretch", sets: 1, reps: null, durationSeconds: 30, restSeconds: 10, unilateral: true },
      { name: "Hip Circles", sets: 1, reps: null, durationSeconds: 30, restSeconds: 10 },
      { name: "Arm Circles", sets: 1, reps: null, durationSeconds: 30, restSeconds: 10 },
      { name: "Bodyweight Squat", sets: 1, reps: 12, durationSeconds: null, restSeconds: 10 },
      { name: "Standing Forward Fold", sets: 1, reps: null, durationSeconds: 40, restSeconds: 0 },
    ],
  },
  {
    id: "routine-desk-break",
    kind: "routine",
    title: "Desk Break",
    difficulty: "beginner",
    estimatedMinutes: 3,
    target: "Neck, back, hips",
    exercises: [
      { name: "Stand Up and Reach", sets: 1, reps: null, durationSeconds: 20, restSeconds: 5 },
      { name: "Seated Spinal Twist", sets: 1, reps: null, durationSeconds: 20, restSeconds: 5, unilateral: true },
      { name: "Chin Tucks", sets: 1, reps: 10, durationSeconds: null, restSeconds: 5 },
      { name: "Standing Hip Flexor Stretch", sets: 1, reps: null, durationSeconds: 20, restSeconds: 5, unilateral: true },
      { name: "Calf Raises", sets: 1, reps: 15, durationSeconds: null, restSeconds: 0 },
    ],
  },
  {
    id: "routine-neck-shoulders",
    kind: "routine",
    title: "Neck & Shoulders",
    difficulty: "beginner",
    estimatedMinutes: 4,
    target: "Neck, shoulders",
    exercises: [
      { name: "Neck Side Stretch", sets: 1, reps: null, durationSeconds: 25, restSeconds: 5, unilateral: true },
      { name: "Shoulder Rolls", sets: 1, reps: 12, durationSeconds: null, restSeconds: 5 },
      { name: "Doorway Chest Stretch", sets: 1, reps: null, durationSeconds: 30, restSeconds: 5 },
      { name: "Wall Angels", sets: 1, reps: 10, durationSeconds: null, restSeconds: 5 },
      { name: "Upper Trap Stretch", sets: 1, reps: null, durationSeconds: 25, restSeconds: 0, unilateral: true },
    ],
  },
  {
    id: "routine-evening-stretch",
    kind: "routine",
    title: "Evening Stretch",
    difficulty: "beginner",
    estimatedMinutes: 4,
    target: "Wind down",
    exercises: [
      { name: "Child's Pose", sets: 1, reps: null, durationSeconds: 45, restSeconds: 5 },
      { name: "Figure-Four Stretch", sets: 1, reps: null, durationSeconds: 30, restSeconds: 5, unilateral: true },
      { name: "Supine Twist", sets: 1, reps: null, durationSeconds: 30, restSeconds: 5, unilateral: true },
      { name: "Legs Up the Wall", sets: 1, reps: null, durationSeconds: 60, restSeconds: 0 },
    ],
  },
  {
    id: "routine-wake-up-7",
    kind: "routine",
    title: "Wake-Up in 7 Moves",
    difficulty: "beginner",
    estimatedMinutes: 7,
    target: "Energy",
    exercises: [
      { name: "Jumping Jacks", sets: 1, reps: null, durationSeconds: 40, restSeconds: 15 },
      { name: "Bodyweight Squat", sets: 1, reps: 15, durationSeconds: null, restSeconds: 15 },
      { name: "Push-Ups", sets: 1, reps: 10, durationSeconds: null, restSeconds: 15 },
      { name: "Reverse Lunge", sets: 1, reps: 10, durationSeconds: null, restSeconds: 15, unilateral: true },
      { name: "Plank", sets: 1, reps: null, durationSeconds: 40, restSeconds: 15 },
      { name: "Glute Bridge", sets: 1, reps: 15, durationSeconds: null, restSeconds: 15 },
      { name: "High Knees", sets: 1, reps: null, durationSeconds: 30, restSeconds: 0 },
    ],
  },
  {
    id: "routine-core-5",
    kind: "routine",
    title: "Core in 5",
    difficulty: "intermediate",
    estimatedMinutes: 5,
    target: "Core",
    exercises: [
      { name: "Dead Bug", sets: 1, reps: 12, durationSeconds: null, restSeconds: 15 },
      { name: "Side Plank", sets: 1, reps: null, durationSeconds: 30, restSeconds: 15, unilateral: true },
      { name: "Bird Dog", sets: 1, reps: 12, durationSeconds: null, restSeconds: 15 },
      { name: "Hollow Hold", sets: 1, reps: null, durationSeconds: 30, restSeconds: 15 },
      { name: "Plank", sets: 1, reps: null, durationSeconds: 45, restSeconds: 0 },
    ],
  },
];

export function isRoutine(workout: Pick<Workout, "id" | "kind">): boolean {
  return workout.kind === "routine" || workout.id.startsWith("routine-");
}

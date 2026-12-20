import type { WorkoutEntry } from '@/types/workout';

/**
 * Logging reps also logs calories: in practice 50 reps burn about 50 kcal, so a
 * rep entry carries `reps × KCAL_PER_REP` as its active kcal and there is no
 * second tap in the calorie card. The value is stored on the entry when it is
 * logged (not derived at read time), so days logged before this rule, where the
 * calories were entered separately, are not counted twice.
 */
export const KCAL_PER_REP = 1;

export function kcalForReps(reps: number): number {
  return Math.round(reps * KCAL_PER_REP);
}

/** A rep entry whose active kcal was filled in from its reps, so it follows them on edit. */
export function isKcalFromReps(
  entry: Pick<WorkoutEntry, 'reps' | 'activeKcal' | 'totalKcal'>
): boolean {
  return (
    entry.reps > 0 &&
    entry.totalKcal === 0 &&
    entry.activeKcal === kcalForReps(entry.reps)
  );
}

/**
 * Calories accumulate across log entries for a given day, the same way reps do
 * (e.g. logging +100 then +100 should total 200, not stay at 100).
 *
 * Active and total kcal are summed independently, then the larger of the two
 * sums is used as the day's calorie total — "total" calories from a fitness
 * tracker typically already includes "active" calories, so summing both
 * together would double-count them.
 */
export function sumKcalForDay(
  entries: Pick<WorkoutEntry, 'activeKcal' | 'totalKcal'>[]
): number {
  const activeSum = entries.reduce((sum, entry) => sum + entry.activeKcal, 0);
  const totalSum = entries.reduce((sum, entry) => sum + entry.totalKcal, 0);
  return Math.max(activeSum, totalSum);
}

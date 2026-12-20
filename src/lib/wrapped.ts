import { ACHIEVEMENTS } from '@/data/achievements';
import { sumKcalForDay } from '@/lib/kcal';
import { calculateStatsFromWorkouts } from '@/store/workout-store';

import type { Achievement, WorkoutEntry } from '@/types/workout';

/**
 * Wrapped: a look back at one training year, computed entirely from the log.
 * Nothing here is stored; the story recomputes it when it opens.
 */

export interface WrappedAchievement {
  id: string;
  name: string;
  icon: string;
  tier: Achievement['tier'];
  xpReward: number;
  /** YYYY-MM-DD the log first met the requirement. */
  date: string;
}

export interface WrappedData {
  year: number;
  firstDate: string | null;
  activeDays: number;
  totalReps: number;
  avgRepsPerActiveDay: number;
  totalKcal: number;
  bestDay: { date: string; reps: number } | null;
  /** One entry per month from the first month with data to the last month of the year so far. */
  months: { month: number; reps: number }[];
  bestMonth: { month: number; reps: number } | null;
  peakHour: { hour: number; count: number } | null;
  levelStart: number;
  levelEnd: number;
  xpGained: number;
  /** Achievements first unlocked this year, oldest first. */
  achievements: WrappedAchievement[];
  firstAchievement: WrappedAchievement | null;
  rarestAchievement: WrappedAchievement | null;
  /** Up to eight of this year's unlocks for the board, rarest first. */
  boardBadges: WrappedAchievement[];
}

const TIER_RANK: Record<Achievement['tier'], number> = {
  bronze: 0,
  silver: 1,
  gold: 2,
  diamond: 3,
};

/** Wrapped shows in December and in January (for the year that just ended). */
export function isWrappedSeason(now: Date): boolean {
  const month = now.getMonth();
  return month === 11 || month === 0;
}

export function wrappedYear(now: Date): number {
  return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
}

function hasActivity(entry: WorkoutEntry): boolean {
  return entry.reps > 0 || entry.activeKcal > 0 || entry.totalKcal > 0;
}

function inYear(entry: WorkoutEntry, year: number): boolean {
  return entry.date.startsWith(`${year}-`);
}

export function hasWrappedData(workouts: WorkoutEntry[], year: number): boolean {
  return workouts.some((entry) => inYear(entry, year) && hasActivity(entry));
}

export function hourLabel(hour: number): string {
  if (hour >= 5 && hour < 11) return 'Early bird';
  if (hour >= 11 && hour < 14) return 'Lunch-break lifter';
  if (hour >= 14 && hour < 18) return 'Afternoon grinder';
  if (hour >= 18 && hour < 22) return 'Evening warrior';
  return 'Night owl';
}

function compareRarity(a: WrappedAchievement, b: WrappedAchievement): number {
  return (
    TIER_RANK[b.tier] - TIER_RANK[a.tier] ||
    b.xpReward - a.xpReward ||
    b.date.localeCompare(a.date)
  );
}

/**
 * The date each achievement unlocked, found by replaying the log one day at a
 * time: after each day, whatever is newly unlocked unlocked on that day. The
 * app stores no unlock dates, so this is the only way to know them.
 */
export function achievementUnlockDates(
  workouts: WorkoutEntry[],
  untilDate: string
): Map<string, string> {
  const sorted = workouts
    .filter((entry) => entry.date <= untilDate)
    .sort((a, b) => a.date.localeCompare(b.date) || a.timestamp - b.timestamp);

  const unlockDates = new Map<string, string>();
  let index = 0;

  while (index < sorted.length) {
    const date = sorted[index].date;
    while (index < sorted.length && sorted[index].date === date) index++;

    const { unlockedAchievements } = calculateStatsFromWorkouts(sorted.slice(0, index));
    for (const id of unlockedAchievements) {
      if (!unlockDates.has(id)) unlockDates.set(id, date);
    }
  }

  return unlockDates;
}

export function buildWrapped(
  workouts: WorkoutEntry[],
  year: number,
  now: Date = new Date()
): WrappedData {
  const yearEntries = workouts.filter((entry) => inYear(entry, year) && hasActivity(entry));

  const byDate = new Map<string, WorkoutEntry[]>();
  for (const entry of yearEntries) {
    const list = byDate.get(entry.date);
    if (list) list.push(entry);
    else byDate.set(entry.date, [entry]);
  }
  const dates = Array.from(byDate.keys()).sort();

  let totalReps = 0;
  let totalKcal = 0;
  let bestDay: WrappedData['bestDay'] = null;
  const repsByMonth = new Array<number>(12).fill(0);

  for (const date of dates) {
    const entries = byDate.get(date) ?? [];
    const reps = entries.reduce((sum, entry) => sum + entry.reps, 0);
    totalReps += reps;
    totalKcal += sumKcalForDay(entries);
    repsByMonth[Number(date.slice(5, 7)) - 1] += reps;
    if (reps > 0 && (!bestDay || reps > bestDay.reps)) bestDay = { date, reps };
  }

  const firstDate = dates[0] ?? null;
  const firstMonth = firstDate ? Number(firstDate.slice(5, 7)) - 1 : 0;
  const lastMonth = year === now.getFullYear() ? now.getMonth() : 11;
  const months: WrappedData['months'] = [];
  for (let month = firstMonth; firstDate && month <= lastMonth; month++) {
    months.push({ month, reps: repsByMonth[month] });
  }
  const bestMonth = months.reduce<WrappedData['bestMonth']>(
    (best, entry) => (entry.reps > 0 && (!best || entry.reps > best.reps) ? entry : best),
    null
  );

  const hourBuckets = new Array<number>(24).fill(0);
  for (const entry of yearEntries) hourBuckets[new Date(entry.timestamp).getHours()] += 1;
  let peakHour: WrappedData['peakHour'] = null;
  hourBuckets.forEach((count, hour) => {
    if (count > 0 && (!peakHour || count > peakHour.count)) peakHour = { hour, count };
  });

  // Level is about the whole log: what you started the year with, what you end it with.
  const before = workouts.filter((entry) => entry.date < `${year}-01-01`);
  const through = workouts.filter((entry) => entry.date <= `${year}-12-31`);
  const startStats = calculateStatsFromWorkouts(before);
  const endStats = calculateStatsFromWorkouts(through);

  const unlockDates = achievementUnlockDates(workouts, `${year}-12-31`);
  const achievements: WrappedAchievement[] = [];
  for (const achievement of ACHIEVEMENTS) {
    const date = unlockDates.get(achievement.id);
    if (!date || !date.startsWith(`${year}-`)) continue;
    achievements.push({
      id: achievement.id,
      name: achievement.name,
      icon: achievement.icon,
      tier: achievement.tier,
      xpReward: achievement.xpReward,
      date,
    });
  }
  // Stable within a day: ACHIEVEMENTS order breaks ties.
  achievements.sort((a, b) => a.date.localeCompare(b.date));

  const byRarity = [...achievements].sort(compareRarity);

  return {
    year,
    firstDate,
    activeDays: dates.length,
    totalReps,
    avgRepsPerActiveDay: dates.length > 0 ? Math.round(totalReps / dates.length) : 0,
    totalKcal,
    bestDay,
    months,
    bestMonth,
    peakHour,
    levelStart: startStats.level,
    levelEnd: endStats.level,
    xpGained: Math.max(0, endStats.totalXP - startStats.totalXP),
    achievements,
    firstAchievement: achievements[0] ?? null,
    rarestAchievement: byRarity[0] ?? null,
    boardBadges: byRarity.slice(0, 8),
  };
}

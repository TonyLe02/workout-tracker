import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { format, parseISO, differenceInDays } from 'date-fns';

import { ACHIEVEMENTS } from '@/data/achievements';
import { isKcalFromReps, kcalForReps, sumKcalForDay } from '@/lib/kcal';

import type { WorkoutEntry, UserStats, DailyGoal } from '@/types/workout';
import {
  XP_PER_REP,
  XP_PER_ACTIVE_KCAL,
  calculateLevel,
} from '@/types/workout';

interface WorkoutStore {
  // Data
  workouts: WorkoutEntry[];
  stats: UserStats;
  dailyGoal: DailyGoal;
  newAchievements: string[]; // For showing unlock animations

  // Actions
  addWorkout: (workout: Omit<WorkoutEntry, 'id' | 'timestamp'>) => WorkoutEntry;
  deleteWorkout: (id: string) => void;
  editWorkout: (id: string, updates: Partial<Pick<WorkoutEntry, 'reps' | 'activeKcal' | 'totalKcal'>>) => void;
  hydrateData: (data: { workouts: WorkoutEntry[]; dailyGoal: DailyGoal }) => void;
  setDailyGoal: (goal: DailyGoal) => void;
  clearNewAchievements: () => void;
  getWorkoutsForDate: (date: string) => WorkoutEntry[];
  getWorkoutsForWeek: () => WorkoutEntry[];
  getTodayStats: () => {
    reps: number;
    activeKcal: number;
    totalKcal: number;
    kcal: number;
    repsKcal: number;
  };
}

const DEFAULT_STATS: UserStats = {
  totalXP: 0,
  level: 1,
  currentStreak: 0,
  longestStreak: 0,
  totalReps: 0,
  totalActiveKcal: 0,
  totalWorkouts: 0,
  unlockedAchievements: [],
  lastWorkoutDate: null,
};

const DEFAULT_GOAL: DailyGoal = {
  reps: 400,
  activeKcal: 300,
};

export function calculateStatsFromWorkouts(workouts: WorkoutEntry[]): UserStats {
  const totalReps = workouts.reduce((sum, workout) => sum + workout.reps, 0);

  // Group workouts by date and sum kcal per day (same additive rule as reps)
  const workoutsByDate: Record<string, WorkoutEntry[]> = {};
  for (const workout of workouts) {
    if (!workoutsByDate[workout.date]) workoutsByDate[workout.date] = [];
    workoutsByDate[workout.date].push(workout);
  }

  let totalKcal = 0;
  for (const date of Object.keys(workoutsByDate)) {
    totalKcal += sumKcalForDay(workoutsByDate[date]);
  }

  const totalXP = Math.round(
    totalReps * XP_PER_REP + totalKcal * XP_PER_ACTIVE_KCAL
  );
  const workoutDates = new Set(workouts.map((workout) => workout.date));
  const lastWorkoutDate =
    workouts.length > 0
      ? workouts.reduce(
          (latestDate, workout) =>
            workout.date > latestDate ? workout.date : latestDate,
          workouts[0].date
        )
      : null;

  const computedStats: UserStats = {
    ...DEFAULT_STATS,
    totalXP,
    level: calculateLevel(totalXP),
    totalReps,
    totalActiveKcal: totalKcal, // Now stores the calculated total (max of active vs end-of-day)
    totalWorkouts: workoutDates.size,
    lastWorkoutDate,
  };

  const unlockedAchievements: string[] = [];
  const unlockedIds = new Set<string>();

  // Achievement rewards feed back into total XP, so XP-threshold achievements
  // can only be judged once every other reward has landed. A single pass made
  // unlocking depend on array order and could leave an achievement locked while
  // the XP total already cleared its requirement; keep sweeping until a pass
  // unlocks nothing new.
  let unlockedSomething = true;

  while (unlockedSomething) {
    unlockedSomething = false;

    for (const achievement of ACHIEVEMENTS) {
      if (unlockedIds.has(achievement.id)) continue;
      if (!achievement.requirement(computedStats)) continue;

      unlockedIds.add(achievement.id);
      unlockedAchievements.push(achievement.id);
      computedStats.totalXP += achievement.xpReward;
      computedStats.level = calculateLevel(computedStats.totalXP);
      unlockedSomething = true;
    }
  }

  computedStats.unlockedAchievements = unlockedAchievements;

  return computedStats;
}

export const useWorkoutStore = create<WorkoutStore>()(
  persist(
    (set, get) => ({
      workouts: [],
      stats: DEFAULT_STATS,
      dailyGoal: DEFAULT_GOAL,
      newAchievements: [],

      addWorkout: (workoutData) => {
        const id = crypto.randomUUID();
        const timestamp = Date.now();
        const workout: WorkoutEntry = { ...workoutData, id, timestamp };

        set((state) => {
          const newWorkouts = [...state.workouts, workout];
          const newStats = calculateStatsFromWorkouts(newWorkouts);
          const newUnlocked = newStats.unlockedAchievements.filter(
            (achievementId) =>
              !state.stats.unlockedAchievements.includes(achievementId)
          );

          return {
            workouts: newWorkouts,
            stats: newStats,
            newAchievements: [...state.newAchievements, ...newUnlocked],
          };
        });

        return workout;
      },

      deleteWorkout: (id) => {
        set((state) => {
          const workouts = state.workouts.filter((workout) => workout.id !== id);

          return {
            workouts,
            stats: calculateStatsFromWorkouts(workouts),
            newAchievements: [],
          };
        });
      },

      editWorkout: (id, updates) => {
        set((state) => {
          const workouts = state.workouts.map((workout) => {
            if (workout.id !== id) return workout;
            const next = { ...workout, ...updates };
            // Calories that came from reps follow the reps when they change.
            if (
              isKcalFromReps(workout) &&
              updates.reps !== undefined &&
              updates.activeKcal === undefined
            ) {
              next.activeKcal = kcalForReps(updates.reps);
            }
            return next;
          });

          return {
            workouts,
            stats: calculateStatsFromWorkouts(workouts),
            newAchievements: [],
          };
        });
      },

      hydrateData: ({ workouts, dailyGoal }) => {
        set({
          workouts,
          dailyGoal,
          stats: calculateStatsFromWorkouts(workouts),
          newAchievements: [],
        });
      },

      setDailyGoal: (goal) => {
        set({ dailyGoal: goal });
      },

      clearNewAchievements: () => {
        set({ newAchievements: [] });
      },

      getWorkoutsForDate: (date) => {
        return get().workouts.filter((w) => w.date === date);
      },

      getWorkoutsForWeek: () => {
        const now = new Date();
        return get().workouts.filter((w) => {
          const workoutDate = parseISO(w.date);
          return differenceInDays(now, workoutDate) <= 7;
        });
      },

      getTodayStats: () => {
        const today = format(new Date(), 'yyyy-MM-dd');
        const todayWorkouts = get().workouts.filter((w) => w.date === today);

        // Calories accumulate across entries for the day, same as reps.
        const activeKcal = todayWorkouts.reduce((sum, w) => sum + w.activeKcal, 0);
        const totalKcal = todayWorkouts.reduce((sum, w) => sum + w.totalKcal, 0);

        // Total kcal is the max of summed active vs summed total for the day
        const kcal = Math.max(activeKcal, totalKcal);

        // The part of activeKcal that came from logging reps (1 kcal per rep).
        const repsKcal = todayWorkouts
          .filter(isKcalFromReps)
          .reduce((sum, w) => sum + w.activeKcal, 0);

        return {
          reps: todayWorkouts.reduce((sum, w) => sum + w.reps, 0),
          activeKcal,
          totalKcal,
          kcal, // The display value: max(activeKcal, totalKcal)
          repsKcal,
        };
      },
    }),
    {
      name: 'workout-tracker-storage',
    }
  )
);

export interface Exercise {
  id: string;
  name: string;
  duration: number; // in minutes
  caloriesBurned: number;
  type: string;
  timestamp: number;
}

export interface ExerciseType {
  name: string;
  caloriesPerMinute: number;
  icon: string;
}

// Average calories burned per minute for a 70kg (154lb) person
export const EXERCISE_TYPES: ExerciseType[] = [
  { name: 'Walking', caloriesPerMinute: 3.5, icon: '🚶' },
  { name: 'Running', caloriesPerMinute: 10, icon: '🏃' },
  { name: 'Cycling', caloriesPerMinute: 7, icon: '🚴' },
  { name: 'Swimming', caloriesPerMinute: 8, icon: '🏊' },
  { name: 'Yoga', caloriesPerMinute: 3, icon: '🧘' },
  { name: 'Weight Training', caloriesPerMinute: 6, icon: '🏋️' },
  { name: 'Dancing', caloriesPerMinute: 5, icon: '💃' },
  { name: 'Jump Rope', caloriesPerMinute: 12, icon: '🪢' },
  { name: 'Hiking', caloriesPerMinute: 6, icon: '⛰️' },
  { name: 'HIIT', caloriesPerMinute: 12, icon: '⚡' },
];

export const ExerciseService = {
  calculateCaloriesBurned(exerciseType: string, durationMinutes: number): number {
    const exercise = EXERCISE_TYPES.find((e) => e.name === exerciseType);
    if (!exercise) return 0;
    return Math.round(exercise.caloriesPerMinute * durationMinutes);
  },

  suggestExercisesToBurnCalories(calories: number): Array<{
    exercise: string;
    duration: number;
    icon: string;
  }> {
    return EXERCISE_TYPES.slice(0, 5).map((exercise) => ({
      exercise: exercise.name,
      duration: Math.round(calories / exercise.caloriesPerMinute),
      icon: exercise.icon,
    }));
  },

  getExerciseTypeByName(name: string): ExerciseType | undefined {
    return EXERCISE_TYPES.find((e) => e.name === name);
  },
};

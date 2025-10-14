import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Meal {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  imageUri: string;
  timestamp: number;
}

export interface Exercise {
  id: string;
  name: string;
  duration: number;
  caloriesBurned: number;
  type: string;
  timestamp: number;
}

export interface UserSettings {
  apiKey: string;
  dailyCalorieGoal: number;
  name: string;
}

const KEYS = {
  MEALS: '@cal_ai_meals',
  EXERCISES: '@cal_ai_exercises',
  SETTINGS: '@cal_ai_settings',
};

export const StorageService = {
  // Settings
  async saveSettings(settings: UserSettings): Promise<void> {
    await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  },

  async getSettings(): Promise<UserSettings | null> {
    const data = await AsyncStorage.getItem(KEYS.SETTINGS);
    return data ? JSON.parse(data) : null;
  },

  async saveApiKey(apiKey: string): Promise<void> {
    const settings = await this.getSettings();
    await this.saveSettings({
      ...settings,
      apiKey,
    } as UserSettings);
  },

  // Meals
  async saveMeal(meal: Meal): Promise<void> {
    const meals = await this.getMeals();
    meals.unshift(meal);
    await AsyncStorage.setItem(KEYS.MEALS, JSON.stringify(meals));
  },

  async getMeals(): Promise<Meal[]> {
    const data = await AsyncStorage.getItem(KEYS.MEALS);
    return data ? JSON.parse(data) : [];
  },

  async getMealsForDate(date: Date): Promise<Meal[]> {
    const meals = await this.getMeals();
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return meals.filter(
      (meal) => meal.timestamp >= startOfDay.getTime() && meal.timestamp <= endOfDay.getTime()
    );
  },

  async deleteMeal(id: string): Promise<void> {
    const meals = await this.getMeals();
    const filtered = meals.filter((meal) => meal.id !== id);
    await AsyncStorage.setItem(KEYS.MEALS, JSON.stringify(filtered));
  },

  // Exercises
  async saveExercise(exercise: Exercise): Promise<void> {
    const exercises = await this.getExercises();
    exercises.unshift(exercise);
    await AsyncStorage.setItem(KEYS.EXERCISES, JSON.stringify(exercises));
  },

  async getExercises(): Promise<Exercise[]> {
    const data = await AsyncStorage.getItem(KEYS.EXERCISES);
    return data ? JSON.parse(data) : [];
  },

  async getExercisesForDate(date: Date): Promise<Exercise[]> {
    const exercises = await this.getExercises();
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return exercises.filter(
      (exercise) =>
        exercise.timestamp >= startOfDay.getTime() && exercise.timestamp <= endOfDay.getTime()
    );
  },

  async deleteExercise(id: string): Promise<void> {
    const exercises = await this.getExercises();
    const filtered = exercises.filter((exercise) => exercise.id !== id);
    await AsyncStorage.setItem(KEYS.EXERCISES, JSON.stringify(filtered));
  },

  async clearAllData(): Promise<void> {
    await AsyncStorage.multiRemove([KEYS.MEALS, KEYS.EXERCISES, KEYS.SETTINGS]);
  },
};

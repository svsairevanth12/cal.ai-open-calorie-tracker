import AppleHealthKit, {
  HealthKitPermissions,
  HealthValue,
  HealthInputOptions,
} from 'react-native-health';
import { Platform } from 'react-native';
import { Exercise } from './storage';

const permissions: HealthKitPermissions = {
  permissions: {
    read: [
      AppleHealthKit.Constants.Permissions.ActiveEnergyBurned,
      AppleHealthKit.Constants.Permissions.Steps,
      AppleHealthKit.Constants.Permissions.Workout,
      AppleHealthKit.Constants.Permissions.DistanceWalkingRunning,
    ],
    write: [
      AppleHealthKit.Constants.Permissions.Workout,
      AppleHealthKit.Constants.Permissions.ActiveEnergyBurned,
    ],
  },
};

export interface HealthExercise {
  activityName: string;
  calories: number;
  duration: number;
  start: string;
  end: string;
}

export const HealthService = {
  async initialize(): Promise<boolean> {
    if (Platform.OS !== 'ios') {
      return false;
    }

    return new Promise((resolve) => {
      AppleHealthKit.initHealthKit(permissions, (error: string) => {
        if (error) {
          console.log('[HealthKit] Initialization error:', error);
          resolve(false);
        } else {
          console.log('[HealthKit] Initialized successfully');
          resolve(true);
        }
      });
    });
  },

  async getActiveCalories(startDate: Date, endDate: Date): Promise<number> {
    if (Platform.OS !== 'ios') {
      return 0;
    }

    return new Promise((resolve) => {
      const options: HealthInputOptions = {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      };

      AppleHealthKit.getActiveEnergyBurned(
        options,
        (err: Object, results: HealthValue[]) => {
          if (err) {
            console.log('[HealthKit] Error getting active calories:', err);
            resolve(0);
            return;
          }

          const total = results.reduce((sum, item) => sum + (item.value || 0), 0);
          resolve(Math.round(total));
        }
      );
    });
  },

  async getSteps(startDate: Date, endDate: Date): Promise<number> {
    if (Platform.OS !== 'ios') {
      return 0;
    }

    return new Promise((resolve) => {
      const options: HealthInputOptions = {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      };

      AppleHealthKit.getStepCount(options, (err: Object, results: HealthValue) => {
        if (err) {
          console.log('[HealthKit] Error getting steps:', err);
          resolve(0);
          return;
        }

        resolve(Math.round(results.value || 0));
      });
    });
  },

  async getTodayWorkouts(): Promise<HealthExercise[]> {
    if (Platform.OS !== 'ios') {
      return [];
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    return this.getWorkouts(startOfDay, endOfDay);
  },

  async getWorkouts(startDate: Date, endDate: Date): Promise<HealthExercise[]> {
    if (Platform.OS !== 'ios') {
      return [];
    }

    return new Promise((resolve) => {
      const options: HealthInputOptions = {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      };

      AppleHealthKit.getSamples(options, (err: Object, results: any[]) => {
        if (err) {
          console.log('[HealthKit] Error getting workouts:', err);
          resolve([]);
          return;
        }

        const workouts: HealthExercise[] = results.map((workout) => ({
          activityName: this.getActivityName(workout.activityType),
          calories: Math.round(workout.calories || 0),
          duration: Math.round((workout.duration || 0) / 60), // Convert to minutes
          start: workout.start,
          end: workout.end,
        }));

        resolve(workouts);
      });
    });
  },

  async saveWorkout(exercise: Exercise): Promise<boolean> {
    if (Platform.OS !== 'ios') {
      return false;
    }

    return new Promise((resolve) => {
      const startDate = new Date(exercise.timestamp);
      const endDate = new Date(exercise.timestamp + exercise.duration * 60 * 1000);

      const workoutOptions = {
        type: this.getWorkoutType(exercise.name),
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        energyBurned: exercise.caloriesBurned,
        energyBurnedUnit: 'kilocalorie',
      };

      AppleHealthKit.saveWorkout(workoutOptions, (err: Object, result: string) => {
        if (err) {
          console.log('[HealthKit] Error saving workout:', err);
          resolve(false);
          return;
        }

        console.log('[HealthKit] Workout saved:', result);
        resolve(true);
      });
    });
  },

  getWorkoutType(exerciseName: string): string {
    const workoutMap: Record<string, string> = {
      Walking: 'Walking',
      Running: 'Running',
      Cycling: 'Cycling',
      Swimming: 'Swimming',
      Yoga: 'Yoga',
      'Weight Training': 'TraditionalStrengthTraining',
      Dancing: 'Dance',
      'Jump Rope': 'JumpRope',
      Hiking: 'Hiking',
      HIIT: 'HighIntensityIntervalTraining',
    };

    return workoutMap[exerciseName] || 'Other';
  },

  getActivityName(activityType: string): string {
    const activityMap: Record<string, string> = {
      Walking: 'Walking',
      Running: 'Running',
      Cycling: 'Cycling',
      Swimming: 'Swimming',
      Yoga: 'Yoga',
      TraditionalStrengthTraining: 'Weight Training',
      Dance: 'Dancing',
      JumpRope: 'Jump Rope',
      Hiking: 'Hiking',
      HighIntensityIntervalTraining: 'HIIT',
    };

    return activityMap[activityType] || activityType;
  },

  async getDailyCalorieHistory(days: number): Promise<{ date: string; calories: number }[]> {
    if (Platform.OS !== 'ios') {
      return [];
    }

    const history: { date: string; calories: number }[] = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);

      const calories = await this.getActiveCalories(date, endDate);

      history.push({
        date: date.toISOString().split('T')[0],
        calories,
      });
    }

    return history;
  },
};

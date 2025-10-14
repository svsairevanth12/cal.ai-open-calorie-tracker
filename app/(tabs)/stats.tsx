import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { StorageService } from '@/services/storage';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

type Period = 'daily' | 'weekly' | 'monthly';

export default function StatsScreen() {
  const colorScheme = useColorScheme();
  const [period, setPeriod] = useState<Period>('daily');
  const [calorieData, setCalorieData] = useState<number[]>([]);
  const [exerciseData, setExerciseData] = useState<number[]>([]);
  const [labels, setLabels] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const colors = Colors[colorScheme ?? 'light'];
  const screenWidth = Dimensions.get('window').width;

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [period])
  );

  const loadData = async () => {
    setIsLoading(true);
    try {
      const { calories, exercises, dateLabels } = await getDataForPeriod(period);
      setCalorieData(calories);
      setExerciseData(exercises);
      setLabels(dateLabels);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getDataForPeriod = async (
    selectedPeriod: Period
  ): Promise<{ calories: number[]; exercises: number[]; dateLabels: string[] }> {
    const today = new Date();
    const calories: number[] = [];
    const exercises: number[] = [];
    const dateLabels: string[] = [];

    if (selectedPeriod === 'daily') {
      // Last 7 days
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);

        const meals = await StorageService.getMealsForDate(date);
        const workouts = await StorageService.getExercisesForDate(date);

        calories.push(meals.reduce((sum, meal) => sum + meal.calories, 0));
        exercises.push(workouts.reduce((sum, ex) => sum + ex.caloriesBurned, 0));

        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        dateLabels.push(dayName);
      }
    } else if (selectedPeriod === 'weekly') {
      // Last 4 weeks
      for (let i = 3; i >= 0; i--) {
        const weekStart = new Date(today);
        weekStart.setDate(weekStart.getDate() - (i * 7 + 7));
        weekStart.setHours(0, 0, 0, 0);

        let weekCalories = 0;
        let weekExercises = 0;

        for (let j = 0; j < 7; j++) {
          const date = new Date(weekStart);
          date.setDate(date.getDate() + j);

          const meals = await StorageService.getMealsForDate(date);
          const workouts = await StorageService.getExercisesForDate(date);

          weekCalories += meals.reduce((sum, meal) => sum + meal.calories, 0);
          weekExercises += workouts.reduce((sum, ex) => sum + ex.caloriesBurned, 0);
        }

        calories.push(Math.round(weekCalories / 7)); // Average per day
        exercises.push(Math.round(weekExercises / 7));

        const weekLabel = `W${4 - i}`;
        dateLabels.push(weekLabel);
      }
    } else {
      // Last 6 months
      for (let i = 5; i >= 0; i--) {
        const monthStart = new Date(today);
        monthStart.setMonth(monthStart.getMonth() - i);
        monthStart.setDate(1);
        monthStart.setHours(0, 0, 0, 0);

        const monthEnd = new Date(monthStart);
        monthEnd.setMonth(monthEnd.getMonth() + 1);
        monthEnd.setDate(0);

        let monthCalories = 0;
        let monthExercises = 0;
        let daysInMonth = 0;

        const currentDate = new Date(monthStart);
        while (currentDate <= monthEnd && currentDate <= today) {
          const meals = await StorageService.getMealsForDate(currentDate);
          const workouts = await StorageService.getExercisesForDate(currentDate);

          monthCalories += meals.reduce((sum, meal) => sum + meal.calories, 0);
          monthExercises += workouts.reduce((sum, ex) => sum + ex.caloriesBurned, 0);

          daysInMonth++;
          currentDate.setDate(currentDate.getDate() + 1);
        }

        const avgCalories = daysInMonth > 0 ? Math.round(monthCalories / daysInMonth) : 0;
        const avgExercises = daysInMonth > 0 ? Math.round(monthExercises / daysInMonth) : 0;

        calories.push(avgCalories);
        exercises.push(avgExercises);

        const monthName = monthStart.toLocaleDateString('en-US', { month: 'short' });
        dateLabels.push(monthName);
      }
    }

    return { calories, exercises, dateLabels };
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  const netCalories = calorieData.map((cal, index) => cal - exerciseData[index]);
  const avgCalories = Math.round(
    calorieData.reduce((a, b) => a + b, 0) / (calorieData.length || 1)
  );
  const avgExercise = Math.round(
    exerciseData.reduce((a, b) => a + b, 0) / (exerciseData.length || 1)
  );
  const avgNet = avgCalories - avgExercise;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: colors.text }]}>Statistics</Text>

      <View style={styles.periodSelector}>
        <TouchableOpacity
          style={[
            styles.periodButton,
            {
              backgroundColor: period === 'daily' ? colors.tint : colors.card,
            },
          ]}
          onPress={() => setPeriod('daily')}
        >
          <Text
            style={[
              styles.periodButtonText,
              { color: period === 'daily' ? '#fff' : colors.text },
            ]}
          >
            Daily
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.periodButton,
            {
              backgroundColor: period === 'weekly' ? colors.tint : colors.card,
            },
          ]}
          onPress={() => setPeriod('weekly')}
        >
          <Text
            style={[
              styles.periodButtonText,
              { color: period === 'weekly' ? '#fff' : colors.text },
            ]}
          >
            Weekly
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.periodButton,
            {
              backgroundColor: period === 'monthly' ? colors.tint : colors.card,
            },
          ]}
          onPress={() => setPeriod('monthly')}
        >
          <Text
            style={[
              styles.periodButtonText,
              { color: period === 'monthly' ? '#fff' : colors.text },
            ]}
          >
            Monthly
          </Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Averages</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.tint }]}>{avgCalories}</Text>
            <Text style={[styles.statLabel, { color: colors.text }]}>Food</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#ff6b6b' }]}>{avgExercise}</Text>
            <Text style={[styles.statLabel, { color: colors.text }]}>Exercise</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.tint }]}>{avgNet}</Text>
            <Text style={[styles.statLabel, { color: colors.text }]}>Net</Text>
          </View>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Calorie Intake</Text>
        <LineChart
          data={{
            labels: labels,
            datasets: [
              {
                data: calorieData.length > 0 ? calorieData : [0],
              },
            ],
          }}
          width={screenWidth - 60}
          height={220}
          chartConfig={{
            backgroundColor: colors.card,
            backgroundGradientFrom: colors.card,
            backgroundGradientTo: colors.card,
            decimalPlaces: 0,
            color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
            labelColor: (opacity = 1) =>
              colorScheme === 'dark' ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`,
            style: {
              borderRadius: 16,
            },
            propsForDots: {
              r: '6',
              strokeWidth: '2',
              stroke: colors.tint,
            },
          }}
          bezier
          style={styles.chart}
        />
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Calories Burned</Text>
        <BarChart
          data={{
            labels: labels,
            datasets: [
              {
                data: exerciseData.length > 0 ? exerciseData : [0],
              },
            ],
          }}
          width={screenWidth - 60}
          height={220}
          chartConfig={{
            backgroundColor: colors.card,
            backgroundGradientFrom: colors.card,
            backgroundGradientTo: colors.card,
            decimalPlaces: 0,
            color: (opacity = 1) => `rgba(239, 68, 68, ${opacity})`,
            labelColor: (opacity = 1) =>
              colorScheme === 'dark' ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`,
            style: {
              borderRadius: 16,
            },
          }}
          style={styles.chart}
        />
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Net Calories</Text>
        <LineChart
          data={{
            labels: labels,
            datasets: [
              {
                data: netCalories.length > 0 ? netCalories : [0],
              },
            ],
          }}
          width={screenWidth - 60}
          height={220}
          chartConfig={{
            backgroundColor: colors.card,
            backgroundGradientFrom: colors.card,
            backgroundGradientTo: colors.card,
            decimalPlaces: 0,
            color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
            labelColor: (opacity = 1) =>
              colorScheme === 'dark' ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`,
            style: {
              borderRadius: 16,
            },
            propsForDots: {
              r: '6',
              strokeWidth: '2',
              stroke: '#10b981',
            },
          }}
          bezier
          style={styles.chart}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  periodSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  card: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    opacity: 0.7,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
});

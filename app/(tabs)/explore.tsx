import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { StorageService, Meal, Exercise } from '@/services/storage';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';
import { useFocusEffect } from '@react-navigation/native';

export default function DiaryScreen() {
  const colorScheme = useColorScheme();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);

  const colors = Colors[colorScheme ?? 'light'];

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      const allMeals = await StorageService.getMealsForDate(new Date());
      const allExercises = await StorageService.getExercisesForDate(new Date());
      setMeals(allMeals);
      setExercises(allExercises);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const deleteMeal = async (id: string) => {
    Alert.alert('Delete Meal', 'Are you sure you want to delete this meal?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await StorageService.deleteMeal(id);
            loadData();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete meal');
          }
        },
      },
    ]);
  };

  const deleteExercise = async (id: string) => {
    Alert.alert('Delete Exercise', 'Are you sure you want to delete this exercise?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await StorageService.deleteExercise(id);
            loadData();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete exercise');
          }
        },
      },
    ]);
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getTotalCalories = () => {
    return meals.reduce((sum, meal) => sum + meal.calories, 0);
  };

  const getTotalExerciseCalories = () => {
    return exercises.reduce((sum, exercise) => sum + exercise.caloriesBurned, 0);
  };

  const getNetCalories = () => {
    return getTotalCalories() - getTotalExerciseCalories();
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: colors.text }]}>Daily Diary</Text>

      <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.summaryLabel, { color: colors.text }]}>Net Calories</Text>
        <Text style={[styles.summaryValue, { color: colors.tint }]}>
          {getNetCalories()} kcal
        </Text>
        <Text style={[styles.mealCount, { color: colors.text }]}>
          🍽️ {getTotalCalories()} from food • 🏃 -{getTotalExerciseCalories()} from exercise
        </Text>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Meals</Text>
      {meals.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.text }]}>No meals logged today</Text>
        </View>
      ) : (
        <View style={styles.mealsContainer}>
          {meals.map((meal) => (
            <View key={meal.id} style={[styles.mealCard, { backgroundColor: colors.card }]}>
              <Image source={{ uri: meal.imageUri }} style={styles.mealImage} />
              <View style={styles.mealInfo}>
                <View style={styles.mealHeader}>
                  <Text style={[styles.mealName, { color: colors.text }]}>{meal.name}</Text>
                  <Text style={[styles.mealTime, { color: colors.text }]}>
                    {formatTime(meal.timestamp)}
                  </Text>
                </View>
                <View style={styles.nutritionRow}>
                  <View style={styles.nutritionItem}>
                    <Text style={[styles.nutritionValue, { color: colors.tint }]}>
                      {meal.calories}
                    </Text>
                    <Text style={[styles.nutritionLabel, { color: colors.text }]}>kcal</Text>
                  </View>
                  <View style={styles.nutritionItem}>
                    <Text style={[styles.nutritionValue, { color: colors.tint }]}>
                      {meal.protein}g
                    </Text>
                    <Text style={[styles.nutritionLabel, { color: colors.text }]}>P</Text>
                  </View>
                  <View style={styles.nutritionItem}>
                    <Text style={[styles.nutritionValue, { color: colors.tint }]}>
                      {meal.carbs}g
                    </Text>
                    <Text style={[styles.nutritionLabel, { color: colors.text }]}>C</Text>
                  </View>
                  <View style={styles.nutritionItem}>
                    <Text style={[styles.nutritionValue, { color: colors.tint }]}>
                      {meal.fat}g
                    </Text>
                    <Text style={[styles.nutritionLabel, { color: colors.text }]}>F</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.deleteButton, { backgroundColor: '#ff4444' }]}
                  onPress={() => deleteMeal(meal.id)}
                >
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Exercises</Text>
      {exercises.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: colors.text }]}>No exercises logged today</Text>
        </View>
      ) : (
        <View style={styles.exercisesContainer}>
          {exercises.map((exercise) => (
            <View key={exercise.id} style={[styles.exerciseCard, { backgroundColor: colors.card }]}>
              <View style={styles.exerciseInfo}>
                <Text style={[styles.exerciseName, { color: colors.text }]}>
                  {exercise.name}
                </Text>
                <Text style={[styles.exerciseDuration, { color: colors.text }]}>
                  {exercise.duration} minutes
                </Text>
              </View>
              <View style={styles.exerciseCalories}>
                <Text style={[styles.exerciseCaloriesValue, { color: colors.tint }]}>
                  -{exercise.caloriesBurned}
                </Text>
                <Text style={[styles.exerciseCaloriesLabel, { color: colors.text }]}>kcal</Text>
              </View>
              <TouchableOpacity
                style={[styles.deleteButton, { backgroundColor: '#ff4444' }]}
                onPress={() => deleteExercise(exercise.id)}
              >
                <Text style={styles.deleteButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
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
  summaryCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 16,
    opacity: 0.7,
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 40,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  mealCount: {
    fontSize: 14,
    opacity: 0.6,
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.5,
  },
  mealsContainer: {
    gap: 16,
  },
  mealCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  mealImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  mealInfo: {
    padding: 16,
  },
  mealHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  mealName: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  mealTime: {
    fontSize: 14,
    opacity: 0.6,
  },
  nutritionRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  nutritionItem: {
    alignItems: 'center',
  },
  nutritionValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  nutritionLabel: {
    fontSize: 12,
    opacity: 0.7,
  },
  deleteButton: {
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  deleteButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 12,
  },
  exercisesContainer: {
    gap: 16,
    marginBottom: 24,
  },
  exerciseCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  exerciseInfo: {
    marginBottom: 12,
  },
  exerciseName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  exerciseDuration: {
    fontSize: 14,
    opacity: 0.7,
  },
  exerciseCalories: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  exerciseCaloriesValue: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  exerciseCaloriesLabel: {
    fontSize: 14,
    marginLeft: 4,
    opacity: 0.7,
  },
});

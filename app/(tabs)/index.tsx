import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StorageService, UserSettings, Meal, Exercise } from '@/services/storage';
import { GeminiService } from '@/services/gemini';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

export default function HomeScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [todayMeals, setTodayMeals] = useState<Meal[]>([]);
  const [todayExercises, setTodayExercises] = useState<Exercise[]>([]);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const colors = Colors[colorScheme ?? 'light'];

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    setIsLoading(true);
    try {
      const userSettings = await StorageService.getSettings();
      setSettings(userSettings);

      if (userSettings) {
        const meals = await StorageService.getMealsForDate(new Date());
        const exercises = await StorageService.getExercisesForDate(new Date());
        setTodayMeals(meals);
        setTodayExercises(exercises);

        // Load AI suggestions
        loadAISuggestions(userSettings, meals, exercises);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadAISuggestions = async (
    userSettings: UserSettings,
    meals: Meal[],
    exercises: Exercise[]
  ) => {
    if (!userSettings.apiKey) return;

    setLoadingSuggestions(true);
    try {
      const gemini = new GeminiService(userSettings.apiKey);
      const currentCalories = meals.reduce((sum, meal) => sum + meal.calories, 0);
      const exerciseCalories = exercises.reduce((sum, ex) => sum + ex.caloriesBurned, 0);

      const suggestions = await gemini.getPersonalizedExerciseSuggestions({
        name: userSettings.name || 'User',
        calorieGoal: userSettings.dailyCalorieGoal || 2000,
        currentCalories,
        exerciseCalories,
        recentMeals: meals.slice(0, 3).map((m) => m.name),
      });

      setAiSuggestions(suggestions);
    } catch (error) {
      console.error('Failed to load AI suggestions:', error);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const getTodayCalories = () => {
    return todayMeals.reduce((sum, meal) => sum + meal.calories, 0);
  };

  const getTodayExerciseCalories = () => {
    return todayExercises.reduce((sum, exercise) => sum + exercise.caloriesBurned, 0);
  };

  const getNetCalories = () => {
    return getTodayCalories() - getTodayExerciseCalories();
  };

  const getTodayMacros = () => {
    return {
      protein: todayMeals.reduce((sum, meal) => sum + meal.protein, 0),
      carbs: todayMeals.reduce((sum, meal) => sum + meal.carbs, 0),
      fat: todayMeals.reduce((sum, meal) => sum + meal.fat, 0),
    };
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  if (!settings?.apiKey) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.centerContent}>
          <Text style={[styles.welcomeTitle, { color: colors.text }]}>Welcome to Cal AI</Text>
          <Text style={[styles.welcomeText, { color: colors.text }]}>
            Track your meals with AI-powered food recognition
          </Text>
          <TouchableOpacity
            style={[styles.setupButton, { backgroundColor: colors.tint }]}
            onPress={() => router.push('/(tabs)/settings')}
          >
            <Text style={styles.setupButtonText}>Setup API Key</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const todayCalories = getTodayCalories();
  const exerciseCalories = getTodayExerciseCalories();
  const netCalories = getNetCalories();
  const macros = getTodayMacros();
  const calorieGoal = settings.dailyCalorieGoal || 2000;
  const progress = (netCalories / calorieGoal) * 100;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.greeting, { color: colors.text }]}>
        Hello, {settings.name || 'User'}!
      </Text>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Net Calories</Text>
        <View style={styles.calorieDisplay}>
          <Text style={[styles.calorieNumber, { color: colors.tint }]}>{netCalories}</Text>
          <Text style={[styles.calorieGoal, { color: colors.text }]}>/ {calorieGoal} kcal</Text>
        </View>
        <View style={styles.calorieBreakdown}>
          <Text style={[styles.breakdownText, { color: colors.text }]}>
            🍽️ Food: {todayCalories} kcal
          </Text>
          <Text style={[styles.breakdownText, { color: colors.text }]}>
            🏃 Exercise: -{exerciseCalories} kcal
          </Text>
        </View>
        <View style={[styles.progressBar, { backgroundColor: colors.background }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.tint,
                width: `${Math.min(progress, 100)}%`,
              },
            ]}
          />
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Macros</Text>
        <View style={styles.macroGrid}>
          <View style={styles.macroItem}>
            <Text style={[styles.macroValue, { color: colors.tint }]}>{macros.protein}g</Text>
            <Text style={[styles.macroLabel, { color: colors.text }]}>Protein</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={[styles.macroValue, { color: colors.tint }]}>{macros.carbs}g</Text>
            <Text style={[styles.macroLabel, { color: colors.text }]}>Carbs</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={[styles.macroValue, { color: colors.tint }]}>{macros.fat}g</Text>
            <Text style={[styles.macroLabel, { color: colors.text }]}>Fat</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.addButton, { backgroundColor: colors.tint }]}
        onPress={() => router.push('/(tabs)/add')}
      >
        <Text style={styles.addButtonText}>+ Add Meal</Text>
      </TouchableOpacity>

      {aiSuggestions.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>🤖 AI Suggestions for You</Text>
          {aiSuggestions.map((suggestion, index) => (
            <View key={index} style={styles.suggestionItem}>
              <Text style={[styles.suggestionText, { color: colors.text }]}>• {suggestion}</Text>
            </View>
          ))}
        </View>
      )}

      {loadingSuggestions && (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <ActivityIndicator size="small" color={colors.tint} />
          <Text style={[styles.loadingText, { color: colors.text }]}>
            Getting personalized suggestions...
          </Text>
        </View>
      )}

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Recent Meals</Text>
        {todayMeals.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.text }]}>
            No meals logged today. Tap "Add Meal" to get started!
          </Text>
        ) : (
          todayMeals.slice(0, 3).map((meal) => (
            <View key={meal.id} style={styles.mealItem}>
              <Text style={[styles.mealName, { color: colors.text }]}>{meal.name}</Text>
              <Text style={[styles.mealCalories, { color: colors.tint }]}>
                {meal.calories} kcal
              </Text>
            </View>
          ))
        )}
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
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  welcomeTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  welcomeText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
    opacity: 0.7,
  },
  setupButton: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  setupButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 24,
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
  calorieDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  calorieNumber: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  calorieGoal: {
    fontSize: 20,
    marginLeft: 8,
    opacity: 0.7,
  },
  calorieBreakdown: {
    marginTop: 12,
    marginBottom: 12,
    gap: 4,
  },
  breakdownText: {
    fontSize: 14,
    opacity: 0.7,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  macroGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  macroItem: {
    alignItems: 'center',
  },
  macroValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  macroLabel: {
    fontSize: 14,
    opacity: 0.7,
  },
  addButton: {
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  emptyText: {
    opacity: 0.5,
    textAlign: 'center',
  },
  mealItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  mealName: {
    fontSize: 16,
  },
  mealCalories: {
    fontSize: 16,
    fontWeight: '600',
  },
  suggestionItem: {
    paddingVertical: 8,
  },
  suggestionText: {
    fontSize: 14,
    lineHeight: 20,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 8,
    fontSize: 14,
  },
});

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StorageService, Exercise } from '@/services/storage';
import { ExerciseService, EXERCISE_TYPES } from '@/services/exercise';
import { HealthService } from '@/services/health';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';

export default function ExerciseScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const [selectedExercise, setSelectedExercise] = useState<string | null>(null);
  const [duration, setDuration] = useState('');
  const [caloriesBurned, setCaloriesBurned] = useState(0);

  const colors = Colors[colorScheme ?? 'light'];

  const handleExerciseSelect = (exerciseName: string) => {
    setSelectedExercise(exerciseName);
    if (duration) {
      const calories = ExerciseService.calculateCaloriesBurned(exerciseName, parseInt(duration));
      setCaloriesBurned(calories);
    }
  };

  const handleDurationChange = (value: string) => {
    setDuration(value);
    if (selectedExercise && value) {
      const calories = ExerciseService.calculateCaloriesBurned(
        selectedExercise,
        parseInt(value) || 0
      );
      setCaloriesBurned(calories);
    }
  };

  const saveExercise = async () => {
    if (!selectedExercise) {
      Alert.alert('Error', 'Please select an exercise');
      return;
    }

    if (!duration || parseInt(duration) <= 0) {
      Alert.alert('Error', 'Please enter a valid duration');
      return;
    }

    try {
      const exercise: Exercise = {
        id: Date.now().toString(),
        name: selectedExercise,
        duration: parseInt(duration),
        caloriesBurned: caloriesBurned,
        type: selectedExercise,
        timestamp: Date.now(),
      };

      // Save to local storage
      await StorageService.saveExercise(exercise);

      // Save to Apple Health if on iOS
      if (Platform.OS === 'ios') {
        const healthInitialized = await HealthService.initialize();
        if (healthInitialized) {
          await HealthService.saveWorkout(exercise);
        }
      }

      Alert.alert(
        'Success',
        `Exercise logged! You burned ${caloriesBurned} calories.${
          Platform.OS === 'ios' ? ' Synced to Apple Health.' : ''
        }`
      );
      router.push('/(tabs)/');
    } catch (error) {
      Alert.alert('Error', 'Failed to save exercise');
      console.error(error);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: colors.text }]}>Log Exercise</Text>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Select Exercise</Text>
      <View style={styles.exerciseGrid}>
        {EXERCISE_TYPES.map((exercise) => (
          <TouchableOpacity
            key={exercise.name}
            style={[
              styles.exerciseCard,
              {
                backgroundColor:
                  selectedExercise === exercise.name ? colors.tint : colors.card,
              },
            ]}
            onPress={() => handleExerciseSelect(exercise.name)}
          >
            <Text style={styles.exerciseIcon}>{exercise.icon}</Text>
            <Text
              style={[
                styles.exerciseName,
                {
                  color: selectedExercise === exercise.name ? '#fff' : colors.text,
                },
              ]}
            >
              {exercise.name}
            </Text>
            <Text
              style={[
                styles.exerciseCalories,
                {
                  color: selectedExercise === exercise.name ? '#fff' : colors.text,
                  opacity: 0.7,
                },
              ]}
            >
              {exercise.caloriesPerMinute} cal/min
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Duration (minutes)</Text>
      <TextInput
        style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
        value={duration}
        onChangeText={handleDurationChange}
        placeholder="Enter duration"
        keyboardType="numeric"
        placeholderTextColor={colors.text + '80'}
      />

      {caloriesBurned > 0 && (
        <View style={[styles.resultCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.resultLabel, { color: colors.text }]}>Calories Burned</Text>
          <Text style={[styles.resultValue, { color: colors.tint }]}>{caloriesBurned}</Text>
        </View>
      )}

      <TouchableOpacity
        style={[
          styles.saveButton,
          {
            backgroundColor: selectedExercise && duration ? colors.tint : colors.card,
          },
        ]}
        onPress={saveExercise}
        disabled={!selectedExercise || !duration}
      >
        <Text
          style={[
            styles.saveButtonText,
            {
              color: selectedExercise && duration ? '#fff' : colors.text,
            },
          ]}
        >
          Log Exercise
        </Text>
      </TouchableOpacity>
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
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 8,
  },
  exerciseGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  exerciseCard: {
    width: '47%',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  exerciseIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  exerciseName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  exerciseCalories: {
    fontSize: 12,
  },
  input: {
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 24,
  },
  resultCard: {
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
  },
  resultLabel: {
    fontSize: 16,
    marginBottom: 8,
    opacity: 0.7,
  },
  resultValue: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  saveButton: {
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
});

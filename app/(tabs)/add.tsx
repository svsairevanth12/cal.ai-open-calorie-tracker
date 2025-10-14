import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { StorageService, Meal } from '@/services/storage';
import { GeminiService } from '@/services/gemini';
import { ExerciseService } from '@/services/exercise';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';

export default function AddMealScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);

  const colors = Colors[colorScheme ?? 'light'];

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert('Permission Required', 'Please allow access to your photo library');
      return;
    }

    const pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: true,
    });

    if (!pickerResult.canceled && pickerResult.assets[0]) {
      setImageUri(pickerResult.assets[0].uri);
      setResult(null);
      analyzeImage(pickerResult.assets[0].base64!, pickerResult.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert('Permission Required', 'Please allow access to your camera');
      return;
    }

    const cameraResult = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: true,
    });

    if (!cameraResult.canceled && cameraResult.assets[0]) {
      setImageUri(cameraResult.assets[0].uri);
      setResult(null);
      analyzeImage(cameraResult.assets[0].base64!, cameraResult.assets[0].uri);
    }
  };

  const analyzeImage = async (base64: string, uri: string) => {
    setIsAnalyzing(true);
    try {
      const settings = await StorageService.getSettings();
      if (!settings?.apiKey) {
        Alert.alert('Error', 'Please set up your API key in settings first');
        router.push('/(tabs)/settings');
        return;
      }

      const gemini = new GeminiService(settings.apiKey);
      const analysis = await gemini.analyzeFoodImage(base64);
      setResult({ ...analysis, imageUri: uri });
    } catch (error: any) {
      Alert.alert('Analysis Failed', error.message || 'Failed to analyze image');
      setImageUri(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const saveMeal = async () => {
    if (!result) return;

    try {
      const meal: Meal = {
        id: Date.now().toString(),
        name: result.name,
        calories: result.calories,
        protein: result.protein,
        carbs: result.carbs,
        fat: result.fat,
        imageUri: result.imageUri,
        timestamp: Date.now(),
      };

      await StorageService.saveMeal(meal);
      Alert.alert('Success', 'Meal saved successfully!');
      router.push('/(tabs)/');
    } catch (error) {
      Alert.alert('Error', 'Failed to save meal');
      console.error(error);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: colors.text }]}>Add Meal</Text>

      {!imageUri && !isAnalyzing && (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.tint }]}
            onPress={takePhoto}
          >
            <Text style={styles.actionButtonText}>📷 Take Photo</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.card }]}
            onPress={pickImage}
          >
            <Text style={[styles.actionButtonText, { color: colors.tint }]}>
              🖼️ Choose from Gallery
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {imageUri && (
        <View style={styles.imageContainer}>
          <Image source={{ uri: imageUri }} style={styles.image} />
        </View>
      )}

      {isAnalyzing && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
          <Text style={[styles.loadingText, { color: colors.text }]}>
            Analyzing your food...
          </Text>
        </View>
      )}

      {result && !isAnalyzing && (
        <View style={[styles.resultCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.resultTitle, { color: colors.text }]}>{result.name}</Text>

          <View style={styles.nutritionGrid}>
            <View style={styles.nutritionItem}>
              <Text style={[styles.nutritionValue, { color: colors.tint }]}>
                {result.calories}
              </Text>
              <Text style={[styles.nutritionLabel, { color: colors.text }]}>Calories</Text>
            </View>
            <View style={styles.nutritionItem}>
              <Text style={[styles.nutritionValue, { color: colors.tint }]}>
                {result.protein}g
              </Text>
              <Text style={[styles.nutritionLabel, { color: colors.text }]}>Protein</Text>
            </View>
            <View style={styles.nutritionItem}>
              <Text style={[styles.nutritionValue, { color: colors.tint }]}>
                {result.carbs}g
              </Text>
              <Text style={[styles.nutritionLabel, { color: colors.text }]}>Carbs</Text>
            </View>
            <View style={styles.nutritionItem}>
              <Text style={[styles.nutritionValue, { color: colors.tint }]}>{result.fat}g</Text>
              <Text style={[styles.nutritionLabel, { color: colors.text }]}>Fat</Text>
            </View>
          </View>

          <View style={[styles.suggestionCard, { backgroundColor: colors.background }]}>
            <Text style={[styles.suggestionTitle, { color: colors.text }]}>
              💪 Burn These Calories
            </Text>
            <Text style={[styles.suggestionSubtitle, { color: colors.text }]}>
              Try these exercises to burn {result.calories} calories:
            </Text>
            {ExerciseService.suggestExercisesToBurnCalories(result.calories)
              .slice(0, 3)
              .map((suggestion, index) => (
                <View key={index} style={styles.suggestionItem}>
                  <Text style={styles.suggestionIcon}>{suggestion.icon}</Text>
                  <Text style={[styles.suggestionText, { color: colors.text }]}>
                    {suggestion.exercise}: {suggestion.duration} min
                  </Text>
                </View>
              ))}
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.secondaryButton, { backgroundColor: colors.background }]}
              onPress={() => {
                setImageUri(null);
                setResult(null);
              }}
            >
              <Text style={[styles.secondaryButtonText, { color: colors.text }]}>Retake</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: colors.tint }]}
              onPress={saveMeal}
            >
              <Text style={styles.primaryButtonText}>Save Meal</Text>
            </TouchableOpacity>
          </View>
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
    marginBottom: 24,
  },
  buttonContainer: {
    gap: 16,
  },
  actionButton: {
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  imageContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
  },
  image: {
    width: '100%',
    height: 300,
    resizeMode: 'cover',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  resultCard: {
    borderRadius: 16,
    padding: 24,
    marginTop: 20,
  },
  resultTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  nutritionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    marginBottom: 24,
  },
  nutritionItem: {
    alignItems: 'center',
    width: '45%',
    marginBottom: 16,
  },
  nutritionValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  nutritionLabel: {
    fontSize: 14,
    opacity: 0.7,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryButton: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  primaryButton: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  suggestionCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  suggestionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  suggestionSubtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 12,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  suggestionIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  suggestionText: {
    fontSize: 16,
  },
});

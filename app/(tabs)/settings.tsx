import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { StorageService, UserSettings } from '@/services/storage';
import { GeminiService } from '@/services/gemini';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/constants/theme';

export default function SettingsScreen() {
  const colorScheme = useColorScheme();
  const [apiKey, setApiKey] = useState('');
  const [name, setName] = useState('');
  const [dailyCalorieGoal, setDailyCalorieGoal] = useState('2000');
  const [isLoading, setIsLoading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);

  const colors = Colors[colorScheme ?? 'light'];

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const settings = await StorageService.getSettings();
      if (settings) {
        setApiKey(settings.apiKey || '');
        setName(settings.name || '');
        setDailyCalorieGoal(settings.dailyCalorieGoal?.toString() || '2000');
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoadingSettings(false);
    }
  };

  const testApiKey = async () => {
    if (!apiKey.trim()) {
      Alert.alert('Error', 'Please enter an API key');
      return;
    }

    setIsTesting(true);
    try {
      const gemini = new GeminiService(apiKey);
      const isValid = await gemini.testApiKey();

      if (isValid) {
        Alert.alert('Success', 'API key is valid!');
      } else {
        Alert.alert('Error', 'Invalid API key. Please check and try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to test API key. Please check and try again.');
    } finally {
      setIsTesting(false);
    }
  };

  const saveSettings = async () => {
    if (!apiKey.trim()) {
      Alert.alert('Error', 'Please enter an API key');
      return;
    }

    if (!name.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }

    const goalNumber = parseInt(dailyCalorieGoal);
    if (isNaN(goalNumber) || goalNumber < 500 || goalNumber > 10000) {
      Alert.alert('Error', 'Please enter a valid calorie goal (500-10000)');
      return;
    }

    setIsLoading(true);
    try {
      const settings: UserSettings = {
        apiKey: apiKey.trim(),
        name: name.trim(),
        dailyCalorieGoal: goalNumber,
      };

      await StorageService.saveSettings(settings);
      Alert.alert('Success', 'Settings saved successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to save settings');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoadingSettings) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.title, { color: colors.text }]}>Settings</Text>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Name</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
          value={name}
          onChangeText={setName}
          placeholder="Enter your name"
          placeholderTextColor={colors.text + '80'}
        />
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Daily Calorie Goal</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
          value={dailyCalorieGoal}
          onChangeText={setDailyCalorieGoal}
          placeholder="2000"
          keyboardType="numeric"
          placeholderTextColor={colors.text + '80'}
        />
      </View>

      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Google AI Studio API Key</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
          value={apiKey}
          onChangeText={setApiKey}
          placeholder="Enter your Gemini API key"
          secureTextEntry
          autoCapitalize="none"
          placeholderTextColor={colors.text + '80'}
        />
        <Text style={[styles.hint, { color: colors.text + '80' }]}>
          Get your API key from Google AI Studio (makersuite.google.com)
        </Text>

        <TouchableOpacity
          style={[styles.testButton, { backgroundColor: colors.card }]}
          onPress={testApiKey}
          disabled={isTesting}
        >
          {isTesting ? (
            <ActivityIndicator size="small" color={colors.tint} />
          ) : (
            <Text style={[styles.testButtonText, { color: colors.tint }]}>Test API Key</Text>
          )}
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[styles.saveButton, { backgroundColor: colors.tint }]}
        onPress={saveSettings}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.saveButtonText}>Save Settings</Text>
        )}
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
    marginBottom: 30,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
  },
  hint: {
    fontSize: 12,
    marginTop: 6,
  },
  testButton: {
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  testButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 12,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

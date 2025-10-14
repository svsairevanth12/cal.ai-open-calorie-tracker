import axios from 'axios';

export interface FoodAnalysisResult {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export class GeminiService {
  private apiKey: string;
  private baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async analyzeFoodImage(base64Image: string): Promise<FoodAnalysisResult> {
    try {
      const prompt = `Analyze this food image and provide nutritional information in JSON format.
      Return ONLY a JSON object with these exact fields: name (string), calories (number), protein (number in grams), carbs (number in grams), fat (number in grams).
      If you cannot identify the food, return reasonable estimates based on what you can see.
      Example format: {"name": "Chicken Salad", "calories": 350, "protein": 30, "carbs": 15, "fat": 18}`;

      const response = await axios.post(
        `${this.baseUrl}?key=${this.apiKey}`,
        {
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: 'image/jpeg',
                    data: base64Image,
                  },
                },
              ],
            },
          ],
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      const text = response.data.candidates[0].content.parts[0].text;

      // Extract JSON from response (remove markdown code blocks if present)
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Failed to parse food analysis response');
      }

      const result = JSON.parse(jsonMatch[0]);

      return {
        name: result.name || 'Unknown Food',
        calories: Math.round(result.calories || 0),
        protein: Math.round(result.protein || 0),
        carbs: Math.round(result.carbs || 0),
        fat: Math.round(result.fat || 0),
      };
    } catch (error) {
      console.error('Gemini API error:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.error?.message || 'Failed to analyze food image');
      }
      throw new Error('Failed to analyze food image');
    }
  }

  async testApiKey(): Promise<boolean> {
    try {
      await axios.post(
        `${this.baseUrl}?key=${this.apiKey}`,
        {
          contents: [
            {
              parts: [{ text: 'Hello' }],
            },
          ],
        }
      );
      return true;
    } catch {
      return false;
    }
  }

  async getPersonalizedExerciseSuggestions(userProfile: {
    name: string;
    calorieGoal: number;
    currentCalories: number;
    exerciseCalories: number;
    recentMeals: string[];
  }): Promise<string[]> {
    try {
      const prompt = `You are a fitness coach. Based on this user profile:
- Name: ${userProfile.name}
- Daily calorie goal: ${userProfile.calorieGoal} kcal
- Calories consumed today: ${userProfile.currentCalories} kcal
- Calories burned from exercise: ${userProfile.exerciseCalories} kcal
- Net calories: ${userProfile.currentCalories - userProfile.exerciseCalories} kcal
- Recent meals: ${userProfile.recentMeals.join(', ')}

Provide 5 personalized exercise suggestions to help them reach their goals. Consider their current activity level and make it motivating and achievable.

Return ONLY a JSON array of 5 exercise suggestions as strings. Each suggestion should be 1-2 sentences.
Example format: ["Try a 30-minute brisk walk after dinner to burn extra calories", "Add 15 minutes of yoga in the morning for flexibility"]`;

      const response = await axios.post(
        `${this.baseUrl}?key=${this.apiKey}`,
        {
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      const text = response.data.candidates[0].content.parts[0].text;

      // Extract JSON array from response
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        // Return default suggestions if parsing fails
        return [
          'Try a 30-minute walk to boost your metabolism',
          'Add 20 minutes of cycling for cardio health',
          'Do 15 minutes of bodyweight exercises at home',
          'Take the stairs instead of elevator today',
          'Try a 10-minute HIIT workout for quick calorie burn',
        ];
      }

      const suggestions = JSON.parse(jsonMatch[0]);
      return Array.isArray(suggestions) ? suggestions : [];
    } catch (error) {
      console.error('Gemini AI suggestion error:', error);
      // Return default suggestions on error
      return [
        'Try a 30-minute walk to boost your metabolism',
        'Add 20 minutes of cycling for cardio health',
        'Do 15 minutes of bodyweight exercises at home',
        'Take the stairs instead of elevator today',
        'Try a 10-minute HIIT workout for quick calorie burn',
      ];
    }
  }
}

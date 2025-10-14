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
}

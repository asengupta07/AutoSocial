import { GoogleGenAI, Type } from "@google/genai";
import { getPrompt, type PromptContext } from "./prompts";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY!;

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

// JSON schema for structured output — matches our Post model
const postOutputSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Punchy headline for the post, max 100 chars",
    },
    body: {
      type: Type.STRING,
      description: "Main post content. Twitter/X: max 280 chars. Instagram/Facebook: max 2200 chars. Respect platform limit.",
    },
    hashtags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "3-6 relevant hashtags without the # symbol",
    },
    platform: {
      type: Type.STRING,
      enum: ["twitter", "instagram", "facebook", "all"],
      description: "Best platform for this content",
    },
    visualSuggestions: {
      type: Type.STRING,
      description: "Optional: image/carousel prompt for match-preview (e.g. 'Split image: team A logo left, team B logo right, stadium in background')",
    },
  },
  required: ["title", "body", "hashtags", "platform"],
};

export interface GeneratedPost {
  title: string;
  body: string;
  hashtags: string[];
  platform: string;
  visualSuggestions?: string;
}

export async function generatePost(
  ctx: PromptContext
): Promise<GeneratedPost> {
  const prompt = getPrompt(ctx);

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: postOutputSchema,
      temperature: 0.9,
      topP: 0.95,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Gemini returned empty response");
  }

  const parsed: GeneratedPost = JSON.parse(text);
  return parsed;
}

export { ai };

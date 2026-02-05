import { GoogleGenAI, Type } from "@google/genai";
import { STORY_MODEL, IMAGE_MODEL, CHAT_MODEL, SYSTEM_INSTRUCTION, FAST_MODEL } from '../constants';
import { StoryResponse, ImageSize } from '../types';

// Helper to get AI client. Note: For Veo/Pro Image, we need to handle keys differently in the UI layer generally,
// but here we assume process.env.API_KEY is available OR we are using the client created with a fresh key.
const getAiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateStoryStep = async (
  history: { role: string; parts: { text: string }[] }[],
  userInput: string
): Promise<StoryResponse> => {
  const ai = getAiClient();
  
  // We construct the prompt to include the user's choice
  const userMessage = userInput;

  // We are using the generateContent method with a strict schema to ensure the UI updates work
  try {
    const response = await ai.models.generateContent({
      model: STORY_MODEL,
      contents: [
        ...history,
        { role: 'user', parts: [{ text: userMessage }] }
      ],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            narrative: { type: Type.STRING },
            choices: { type: Type.ARRAY, items: { type: Type.STRING } },
            inventoryUpdates: {
              type: Type.OBJECT,
              properties: {
                add: { type: Type.ARRAY, items: { type: Type.STRING } },
                remove: { type: Type.ARRAY, items: { type: Type.STRING } }
              }
            },
            questUpdate: { type: Type.STRING, nullable: true },
            visualDescription: { type: Type.STRING },
            characterDescriptionUpdate: { type: Type.STRING, nullable: true },
            locationUpdate: { type: Type.STRING, nullable: true }
          },
          required: ["narrative", "choices", "visualDescription"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text) as StoryResponse;
  } catch (error) {
    console.error("Story generation error:", error);
    // Fallback response to keep app alive
    return {
      narrative: "The mists of uncertainty swirl around you. The storyteller pauses...",
      choices: ["Try again"],
      visualDescription: "A foggy void.",
      inventoryUpdates: { add: [], remove: [] }
    };
  }
};

export const generateSceneImage = async (
  prompt: string, 
  size: ImageSize
): Promise<string | null> => {
  // CRITICAL: Check for custom API key selection for Veo/Pro Image models
  // This is handled in the UI flow usually, but we must ensure the client uses the right key.
  // In this environment, process.env.API_KEY is injected, but for the specific Veo requirement
  // the user might have selected a key via window.aistudio.
  // We will assume the environment is set up correctly or the UI prompted for it.
  
  // Create a fresh client instance to ensure we capture any key updates if the environment changed
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [{ text: `Fantasy Art Style. ${prompt}` }]
      },
      config: {
        imageConfig: {
          imageSize: size,
          aspectRatio: "16:9"
        }
      }
    });

    // Extract image
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image generation error:", error);
    return null;
  }
};

export const chatWithBot = async (
  message: string,
  history: { role: string; parts: { text: string }[] }[]
): Promise<string> => {
  const ai = getAiClient();
  try {
    const chat = ai.chats.create({
      model: CHAT_MODEL,
      history: history,
      config: {
        systemInstruction: "You are a helpful assistant for the FateWeaver game. Answer questions about the game world, mechanics, or lore based on the context provided."
      }
    });

    const result = await chat.sendMessage({ message });
    return result.text || "I couldn't hear you clearly.";
  } catch (error) {
    console.error("Chat error:", error);
    return "The spirits are silent.";
  }
};

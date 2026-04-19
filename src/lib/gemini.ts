import { GoogleGenAI } from "@google/genai";

const defaultApiKey = process.env.GEMINI_API_KEY;

export const MODELS = {
  flash: "gemini-3-flash-preview",
  pro: "gemini-3.1-pro-preview",
  art: "gemini-2.5-flash-image",
  lite: "gemini-3.1-flash-lite-preview",
  reasoning: "gemini-3.1-pro-preview",
};

export type Message = {
  role: "user" | "model";
  content: string;
  timestamp: number;
  parts?: any[];
  modelInfo?: {
    name: string;
    provider: string;
  };
};

export function getAIClient(userKey?: string) {
  const key = userKey || defaultApiKey || "";
  return new GoogleGenAI({ apiKey: key });
}

export async function chatStream(
  modelKeyOrName: string,
  messages: Message[],
  systemInstruction?: string,
  userApiKey?: string
) {
  const aiClient = getAIClient(userApiKey);
  
  // Map internal keys to actual model names, otherwise use the string directly
  const actualModel = (MODELS as any)[modelKeyOrName] || modelKeyOrName;

  const contents = messages.map(msg => ({
    role: msg.role,
    parts: [{ text: msg.content }],
  }));

  const response = await aiClient.models.generateContentStream({
    model: actualModel,
    contents,
    config: {
      systemInstruction: systemInstruction || "You are Tarik IDE AI Assistant. You are a high-performance coding and creative workspace assistant.",
    },
  });

  return response;
}

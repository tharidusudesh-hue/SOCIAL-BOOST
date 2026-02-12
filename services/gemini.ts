
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Message, ModelType } from "../types";

// Always use process.env.API_KEY directly as per guidelines

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    // Correctly initializing with the API key from environment variables
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  async streamChat(
    message: string, 
    model: ModelType, 
    history: Message[],
    systemInstruction: string,
    onChunk: (text: string) => void
  ) {
    const chat = this.ai.chats.create({
      model: model,
      config: {
        systemInstruction: systemInstruction,
      }
    });

    try {
      const result = await chat.sendMessageStream({ message });
      let fullText = "";
      
      for await (const chunk of result) {
        // Correctly using .text property (not a method) from GenerateContentResponse
        const chunkText = (chunk as GenerateContentResponse).text || "";
        fullText += chunkText;
        onChunk(fullText);
      }
      
      return fullText;
    } catch (error) {
      console.error("Gemini API Error:", error);
      throw error;
    }
  }

  async generateImage(prompt: string, aspectRatio: "1:1" | "16:9" | "9:16" = "1:1"): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: prompt }]
        },
        config: {
          imageConfig: { aspectRatio }
        }
      });

      // Iterating through all parts to find the image part as per guidelines
      if (response.candidates && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            return `data:image/png;base64,${part.inlineData.data}`;
          }
        }
      }
      throw new Error("No image data returned");
    } catch (error) {
      console.error("Image Generation Error:", error);
      throw error;
    }
  }

  async generateTitle(message: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Generate a 3-5 word concise title for a task starting with: "${message.substring(0, 100)}". Return ONLY the title text.`,
      });
      // Correctly using .text property
      return response.text?.replace(/["']/g, '') || "New Activity";
    } catch (error) {
      return "New Activity";
    }
  }
}

export const geminiService = new GeminiService();

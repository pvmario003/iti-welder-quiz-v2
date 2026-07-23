import { GoogleGenAI, Type } from "@google/genai";
import * as dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey });

const responseSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      num: { type: Type.INTEGER },
      text: { type: Type.STRING }
    },
    required: ["num", "text"]
  }
};

async function main() {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: 'Generate 2 items: 1. Hello, 2. World',
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
      }
    });
    console.log("Success! Response:", response.text);
  } catch (error) {
    console.error("Failed:", error);
  }
}

main();

import { GoogleGenAI } from "@google/genai";
import * as dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
console.log("API Key exists:", !!apiKey);

const ai = new GoogleGenAI({ apiKey: apiKey });

async function main() {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'Hello, respond with success!',
    });
    console.log("Response:", response.text);
  } catch (error) {
    console.error("Error:", error);
  }
}

main();

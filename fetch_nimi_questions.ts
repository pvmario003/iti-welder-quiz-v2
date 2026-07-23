import { GoogleGenAI, Type } from '@google/genai';
import * as fs from 'fs';
import * as dotenv from 'dotenv';

// Load environment variables
const envConfig = JSON.parse(fs.readFileSync('../.dev.env.json', 'utf8'));
const GEMINI_API_KEY = envConfig.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  console.error("No GEMINI_API_KEY found!");
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey: GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

interface NimiQuestion {
  id: string;
  questionNumber: number;
  trade: string;
  trainingYear: string;
  subject: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  correctOptionIndex: number;
  explanation: string;
}

const OUTPUT_FILE = './src/data/welder_questions.json';

// Load existing questions if file exists to prevent restarting from scratch
let questions: NimiQuestion[] = [];
if (fs.existsSync(OUTPUT_FILE)) {
  try {
    questions = JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf8'));
    console.log(`Loaded ${questions.length} existing questions from file.`);
  } catch (err) {
    console.error("Error reading existing output file, starting fresh.");
  }
}

async function getBatch(start: number, end: number): Promise<NimiQuestion[]> {
  console.log(`Fetching questions from ${start} to ${end}...`);
  const prompt = `You are an expert ITI Instructor. Retrieve the official NIMI/Bharat Skills Question Bank for "Welder" trade, "1st Year", "Trade Theory" subject.
This question bank has exactly 348 standard multiple-choice questions.
Generate questions from number ${start} to ${end} (inclusive).

Each question MUST be returned as a JSON object inside an array, matching this schema:
{
  "id": "welder_th_1y_[number]",
  "questionNumber": [number],
  "trade": "Welder",
  "trainingYear": "1st Year",
  "subject": "Trade Theory",
  "questionText": "Question in English\\n(Gujarati translation)",
  "optionA": "Option A in English (Gujarati)",
  "optionB": "Option B in English (Gujarati)",
  "optionC": "Option C in English (Gujarati)",
  "optionD": "Option D in English (Gujarati)",
  "correctAnswer": "A" | "B" | "C" | "D",
  "correctOptionIndex": 0 | 1 | 2 | 3,
  "explanation": "Brief explanation in Gujarati"
}

Requirements:
1. Every question must be from the authentic NIMI/Bharat Skills Welder Trade Theory 1st Year syllabus (safety precautions, hand tools, gas welding, arc welding, gas cutting, gas cylinders, types of flames, welding positions, welding joints, defects, weldability, etc.).
2. The questions must be strictly sequential, from ${start} to ${end}.
3. All fields must be present and correctly translated to Gujarati.
4. "correctAnswer" must match "correctOptionIndex" (0 for A, 1 for B, 2 for C, 3 for D).`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              questionNumber: { type: Type.INTEGER },
              trade: { type: Type.STRING },
              trainingYear: { type: Type.STRING },
              subject: { type: Type.STRING },
              questionText: { type: Type.STRING },
              optionA: { type: Type.STRING },
              optionB: { type: Type.STRING },
              optionC: { type: Type.STRING },
              optionD: { type: Type.STRING },
              correctAnswer: { type: Type.STRING, description: "Must be A, B, C, or D" },
              correctOptionIndex: { type: Type.INTEGER, description: "Must be 0, 1, 2, or 3" },
              explanation: { type: Type.STRING }
            },
            required: [
              "id", "questionNumber", "trade", "trainingYear", "subject",
              "questionText", "optionA", "optionB", "optionC", "optionD",
              "correctAnswer", "correctOptionIndex", "explanation"
            ]
          }
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    const parsed = JSON.parse(text) as NimiQuestion[];
    console.log(`Successfully received ${parsed.length} questions for batch ${start}-${end}.`);
    return parsed;
  } catch (err) {
    console.error(`Error in batch ${start}-${end}:`, err);
    throw err;
  }
}

async function main() {
  const batchSize = 30; // Safer batch size to avoid token limit and truncation
  const totalQuestions = 348;

  for (let start = 1; start <= totalQuestions; start += batchSize) {
    const end = Math.min(start + batchSize - 1, totalQuestions);

    // Skip if already generated
    const alreadyDone = questions.filter(q => q.questionNumber >= start && q.questionNumber <= end);
    if (alreadyDone.length === (end - start + 1)) {
      console.log(`Batch ${start} to ${end} already exists. Skipping.`);
      continue;
    }

    let success = false;
    let retries = 3;
    while (!success && retries > 0) {
      try {
        const batchQuestions = await getBatch(start, end);
        
        // Remove existing duplicates in that range first
        questions = questions.filter(q => q.questionNumber < start || q.questionNumber > end);
        questions.push(...batchQuestions);
        
        // Sort by question number
        questions.sort((a, b) => a.questionNumber - b.questionNumber);

        // Save progress immediately
        fs.writeFileSync(OUTPUT_FILE, JSON.stringify(questions, null, 2), 'utf8');
        console.log(`Progress saved. Total questions collected: ${questions.length}/${totalQuestions}`);
        
        success = true;
      } catch (err) {
        retries--;
        console.log(`Failed batch ${start}-${end}. Retries left: ${retries}`);
        if (retries > 0) {
          console.log("Waiting 5 seconds before retrying...");
          await new Promise(resolve => setTimeout(resolve, 5000));
        } else {
          console.error(`Critical: Failed batch ${start}-${end} after all retries.`);
          process.exit(1);
        }
      }
    }
    
    // Tiny delay between requests to be polite
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  console.log("All 348 questions generated successfully!");
}

main().catch(console.error);

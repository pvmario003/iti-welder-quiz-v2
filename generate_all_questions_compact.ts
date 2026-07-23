import { GoogleGenAI, Type } from "@google/genai";
import * as fs from 'fs';
import * as dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("Error: GEMINI_API_KEY is not defined in the environment.");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

const responseSchema = {
  type: Type.ARRAY,
  description: "Array of extracted questions",
  items: {
    type: Type.ARRAY,
    description: "Compact representation: [questionNumber, questionEnglish, questionGujarati, optionA_English, optionA_Gujarati, optionB_English, optionB_Gujarati, optionC_English, optionC_Gujarati, optionD_English, optionD_Gujarati, correctAnswer, hasFigure, explanation]",
    items: {
      type: Type.STRING
    }
  }
};

async function processBatch(batchText: string, batchIndex: number): Promise<any[]> {
  console.log(`Calling Gemini API for Batch ${batchIndex + 1} with model gemini-3.1-flash-lite...`);
  const prompt = `
You are an expert ITI Instructor and translator.
Convert the following raw OCR text of Welder Trade Theory questions into a structured compact JSON array of arrays.

Format of each question:
[
  "questionNumber", // e.g. "1"
  "questionEnglish", // English question text
  "questionGujarati", // Gujarati translation
  "optionA_English", // English Option A
  "optionA_Gujarati", // Gujarati Option A
  "optionB_English", // English Option B
  "optionB_Gujarati", // Gujarati Option B
  "optionC_English", // English Option C
  "optionC_Gujarati", // Gujarati Option C
  "optionD_English", // English Option D
  "optionD_Gujarati", // Gujarati Option D
  "correctAnswer", // "A", "B", "C", or "D"
  "hasFigure", // "true" or "false"
  "explanation" // Short Gujarati explanation
]

Rules:
1. Extract ALL questions on these pages in sequence. Maintain their question number exactly.
2. Separate English and Gujarati translations. Ensure correct Gujarati spellings and spacing.
3. Determine correct answer based on standard Welder theory (e.g. Calcium carbide produces acetylene, oxygen cylinder is black, etc.).
4. Detect figures correctly (hasFigure is "true" if the question text or options mention figure/diagram/diagrams/આકૃતિ).

Raw OCR text:
${batchText}
`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
        temperature: 0.1,
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response text returned.");
    }

    const rawArray: string[][] = JSON.parse(text);
    console.log(`Extracted ${rawArray.length} questions from Batch ${batchIndex + 1}.`);

    return rawArray.map(arr => {
      const qNum = parseInt(arr[0]) || 0;
      return {
        questionNumber: qNum,
        questionEnglish: arr[1] || "",
        questionGujarati: arr[2] || "",
        optionA_English: arr[3] || "",
        optionA_Gujarati: arr[4] || "",
        optionB_English: arr[5] || "",
        optionB_Gujarati: arr[6] || "",
        optionC_English: arr[7] || "",
        optionC_Gujarati: arr[8] || "",
        optionD_English: arr[9] || "",
        optionD_Gujarati: arr[10] || "",
        correctAnswer: arr[11] || "A",
        hasFigure: arr[12] === "true",
        explanation: arr[13] || ""
      };
    });
  } catch (err: any) {
    console.error(`Error in Batch ${batchIndex + 1}:`, err.message || err);
    return [];
  }
}

async function main() {
  console.log("Reading raw OCR parts...");
  const parts = [
    'src/data/raw_pdf_ocr_part1.json',
    'src/data/raw_pdf_ocr_part2.json',
    'src/data/raw_pdf_ocr_part3.json',
    'src/data/raw_pdf_ocr_part4.json'
  ];

  let allPages: string[] = [];
  for (const file of parts) {
    const pages: string[] = JSON.parse(fs.readFileSync(file, 'utf8'));
    allPages = allPages.concat(pages);
  }

  console.log(`Loaded ${allPages.length} total pages. Forming 3 large batches...`);

  // Split all 58 pages into 3 batches of ~20 pages each
  const batchSize = Math.ceil(allPages.length / 3);
  const batches: string[] = [];
  for (let i = 0; i < allPages.length; i += batchSize) {
    batches.push(allPages.slice(i, i + batchSize).join("\n\n=== NEXT PAGE ===\n\n"));
  }

  let finalQuestions: any[] = [];

  for (let i = 0; i < batches.length; i++) {
    console.log(`--- Starting Large Batch ${i + 1}/${batches.length} ---`);
    const batchQuestions = await processBatch(batches[i], i);
    finalQuestions = finalQuestions.concat(batchQuestions);

    // Save temporary progress
    fs.writeFileSync('src/data/welder_questions.json', JSON.stringify(finalQuestions, null, 2));

    if (i < batches.length - 1) {
      console.log("Waiting 15 seconds to ensure clean rate limit backoff...");
      await new Promise(resolve => setTimeout(resolve, 15000));
    }
  }

  // Deduplicate and sort
  const uniqueMap = new Map<number, any>();
  finalQuestions.forEach(q => {
    if (q.questionNumber) {
      uniqueMap.set(q.questionNumber, q);
    }
  });

  const sortedQuestions = Array.from(uniqueMap.values()).sort((a, b) => a.questionNumber - b.questionNumber);
  fs.writeFileSync('src/data/welder_questions.json', JSON.stringify(sortedQuestions, null, 2));

  console.log(`Seeding generation completed. Total unique questions extracted: ${sortedQuestions.length}`);
}

main().catch(console.error);

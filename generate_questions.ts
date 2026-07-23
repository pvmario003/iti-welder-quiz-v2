import { GoogleGenAI, Type } from "@google/genai";
import * as fs from 'fs';
import * as dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("Error: GEMINI_API_KEY is not defined in the environment.");
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const questionSchema = {
  type: Type.OBJECT,
  properties: {
    questionNumber: { type: Type.INTEGER },
    questionEnglish: { type: Type.STRING },
    questionGujarati: { type: Type.STRING },
    optionA_English: { type: Type.STRING },
    optionA_Gujarati: { type: Type.STRING },
    optionB_English: { type: Type.STRING },
    optionB_Gujarati: { type: Type.STRING },
    optionC_English: { type: Type.STRING },
    optionC_Gujarati: { type: Type.STRING },
    optionD_English: { type: Type.STRING },
    optionD_Gujarati: { type: Type.STRING },
    correctAnswer: { type: Type.STRING, enum: ["A", "B", "C", "D"] },
    hasFigure: { type: Type.BOOLEAN },
    explanation: { type: Type.STRING }
  },
  required: [
    "questionNumber",
    "questionEnglish",
    "questionGujarati",
    "optionA_English",
    "optionA_Gujarati",
    "optionB_English",
    "optionB_Gujarati",
    "optionC_English",
    "optionC_Gujarati",
    "optionD_English",
    "optionD_Gujarati",
    "correctAnswer",
    "hasFigure",
    "explanation"
  ]
};

const responseSchema = {
  type: Type.ARRAY,
  items: questionSchema
};

async function processBatch(batchText: string, batchIndex: number): Promise<any[]> {
  console.log(`Processing batch ${batchIndex + 1}...`);
  const prompt = `
You are an expert ITI Instructor and translator.
Convert the following combined raw OCR text of multiple pages from the Welder Trade Theory question bank into a structured array of questions.

Rules:
1. Extract every single question on these pages. Maintain their question number exactly.
2. Separate the English part and the Gujarati part of each question and each option.
   Example: "1. What is the use of calcium carbide? કેલ્શિ યમ કાર્બાઇડનો ઉપયોગ શુંછે?"
   English: "What is the use of calcium carbide?"
   Gujarati: "કેલ્શિયમ કાર્બાઇડનો ઉપયોગ શું છે?"
3. Separate option text similarly.
   Example:
   Option "Produces nitrogen gas નાઈટ્રો જન ગેસ ઉપયોગ કરે છે" or "a) Produces nitrogen gas નાઈટ્રો જન ગેસ ઉપયોગ કરે છે"
   option_English: "Produces nitrogen gas"
   option_Gujarati: "નાઇટ્રોજન ગેસ ઉત્પન્ન કરે છે"
4. Make sure Gujarati text has corrected spelling and spacing (e.g., use "તૈયાર" instead of "તૈ યાર", "લાલ" instead of "લા લ", "ઇલેક્ટ્રોડ" instead of "ઇલે ટ્રો ડ" or "ઇલેટ્રો ડ").
5. Determine the correct answer option (A, B, C, or D) based on standard ITI Welder Trade Theory.
   - Example 1: Use of calcium carbide is producing acetylene gas (B).
   - Example 2: Percentage of calcium in calcium carbide is 62.5% (A).
   - Example 3: Colour of liquid oxygen is Pale blue (D).
   - Example 4: Temperature liquid oxygen becomes solid is -218.4°C (B).
   - Example 5: Percentage of oxygen in atmosphere is 21% (C).
   - Example 6: Colour of welding oxygen cylinder is Black (D).
   - Example 7: Cylinder fitted with safety fuse plug is Acetylene (D).
   - Example 9: Figure shown is "Rightward" welding technique (A).
   - Example 27: Specify electrode size by "Diameter of core wire" (A).
   Check carefully for "Chosen Option" or correct answers in standard theory. Ensure standard correctness.
6. Check if the question text or options mention "figure" or "diagram" or "gure" or "આકૃતિ". If yes, set hasFigure to true.
7. Provide a short helpful explanation in Gujarati in the "explanation" field (e.g. "કેલ્શિયમ કાર્બાઇડ પાણી સાથે પ્રતિક્રિયા આપીને એસીટીલીન ગેસ ઉત્પન્ન કરે છે.").

Raw Pages Text:
"""
${batchText}
"""
`;

  // We retry up to 3 times in case of rate limits or transient issues
  let retries = 3;
  while (retries > 0) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-flash-latest',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: responseSchema,
          temperature: 0.1,
        }
      });

      const contentText = response.text;
      if (!contentText) {
        throw new Error("Empty response from Gemini API");
      }
      const parsed = JSON.parse(contentText);
      return parsed;
    } catch (error: any) {
      console.error(`Error processing batch ${batchIndex + 1} (retries left: ${retries - 1}):`, error.message || error);
      retries--;
      if (retries > 0) {
        console.log(`Waiting 20 seconds before retry...`);
        await new Promise(resolve => setTimeout(resolve, 20000));
      } else {
        return [];
      }
    }
  }
  return [];
}

async function run() {
  const parts = [
    'src/data/raw_pdf_ocr_part1.json',
    'src/data/raw_pdf_ocr_part2.json',
    'src/data/raw_pdf_ocr_part3.json',
    'src/data/raw_pdf_ocr_part4.json'
  ];

  // Load all raw pages
  let allPages: string[] = [];
  for (const partFile of parts) {
    console.log(`Reading ${partFile}...`);
    const pages: string[] = JSON.parse(fs.readFileSync(partFile, 'utf8'));
    allPages = allPages.concat(pages);
  }

  console.log(`Loaded ${allPages.length} total pages. Grouping into batches of 8 pages...`);
  
  const pageSize = 8;
  const batches: string[] = [];
  for (let i = 0; i < allPages.length; i += pageSize) {
    const pageSlice = allPages.slice(i, i + pageSize);
    batches.push(pageSlice.join("\n\n=== NEXT PAGE ===\n\n"));
  }

  console.log(`Formed ${batches.length} batches. Beginning extraction with a 15-second delay between batches to respect rate limits...`);

  let allQuestions: any[] = [];

  for (let i = 0; i < batches.length; i++) {
    const batchText = batches[i];
    console.log(`--- Starting Batch ${i + 1}/${batches.length} ---`);
    const questionsInBatch = await processBatch(batchText, i);
    console.log(`Extracted ${questionsInBatch.length} questions from Batch ${i + 1}.`);
    
    // Sort questions inside the batch to be defensive
    questionsInBatch.sort((a, b) => (a.questionNumber || 0) - (b.questionNumber || 0));
    allQuestions = allQuestions.concat(questionsInBatch);
    
    // Write progress to filesystem
    fs.writeFileSync('src/data/welder_questions.json', JSON.stringify(allQuestions, null, 2));
    
    if (i < batches.length - 1) {
      console.log(`Waiting 15 seconds before starting next batch...`);
      await new Promise(resolve => setTimeout(resolve, 15000));
    }
  }

  // Ensure unique questions by questionNumber, sorted
  const uniqueMap = new Map<number, any>();
  allQuestions.forEach(q => {
    if (q.questionNumber) {
      uniqueMap.set(q.questionNumber, q);
    }
  });

  const finalQuestions = Array.from(uniqueMap.values()).sort((a, b) => a.questionNumber - b.questionNumber);
  fs.writeFileSync('src/data/welder_questions.json', JSON.stringify(finalQuestions, null, 2));

  console.log(`Extraction complete! Saved ${finalQuestions.length} unique questions to src/data/welder_questions.json`);
}

run().catch(console.error);

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import * as fs from 'fs';

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId || undefined);

async function main() {
  if (!fs.existsSync('src/data/welder_questions.json')) {
    console.error("Error: src/data/welder_questions.json does not exist. Extraction might still be running.");
    process.exit(1);
  }

  const welderQuestions = JSON.parse(fs.readFileSync('src/data/welder_questions.json', 'utf8'));
  console.log(`Loaded ${welderQuestions.length} questions from JSON file.`);

  const now = new Date().toISOString();

  for (const q of welderQuestions) {
    const qNum = q.questionNumber;
    const docId = `welder_th_1y_${String(qNum).padStart(3, '0')}`;

    const data = {
      questionId: docId,
      questionNumber: qNum,
      trade: "Welder",
      trainingYear: "1st Year",
      subject: "Trade Theory",
      questionGujarati: q.questionGujarati || "",
      questionEnglish: q.questionEnglish || "",
      optionA_Gujarati: q.optionA_Gujarati || "",
      optionA_English: q.optionA_English || "",
      optionB_Gujarati: q.optionB_Gujarati || "",
      optionB_English: q.optionB_English || "",
      optionC_Gujarati: q.optionC_Gujarati || "",
      optionC_English: q.optionC_English || "",
      optionD_Gujarati: q.optionD_Gujarati || "",
      optionD_English: q.optionD_English || "",
      correctAnswer: q.correctAnswer || "A",
      figureUrl: q.hasFigure ? `welder_q${qNum}` : "",
      hasFigure: !!q.hasFigure,
      isActive: true,
      createdAt: now,
      updatedAt: now
    };

    try {
      await setDoc(doc(db, 'questions', docId), data);
      console.log(`Seeded question ${qNum} -> ${docId}`);
    } catch (err) {
      console.error(`Failed to seed question ${qNum}:`, err);
    }
  }

  console.log("Seeding complete!");
}

main().catch(console.error);

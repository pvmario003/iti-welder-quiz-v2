import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
import * as fs from 'fs';

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId || undefined);

async function main() {
  if (!fs.existsSync('src/data/es_questions.json')) {
    console.error("Error: src/data/es_questions.json does not exist. Please merge first.");
    process.exit(1);
  }

  const esQuestions = JSON.parse(fs.readFileSync('src/data/es_questions.json', 'utf8'));
  console.log(`Loaded ${esQuestions.length} ES questions from JSON file.`);

  const now = new Date().toISOString();
  let successCount = 0;
  let failCount = 0;

  for (const q of esQuestions) {
    const qNum = q.questionNumber;
    const docId = q.questionId; // Use ES_001, ES_002, ...

    // Map options
    const optA_Guj = q.options.A?.gujarati || "";
    const optA_Eng = q.options.A?.english || "";
    const optB_Guj = q.options.B?.gujarati || "";
    const optB_Eng = q.options.B?.english || "";
    const optC_Guj = q.options.C?.gujarati || "";
    const optC_Eng = q.options.C?.english || "";
    const optD_Guj = q.options.D?.gujarati || "";
    const optD_Eng = q.options.D?.english || "";

    const data = {
      questionId: docId,
      questionNumber: qNum,
      trade: "All", // Map ALL -> All to match QuizContainer's filter: q.trade === 'All'
      trainingYear: "All", // Map ALL -> All to match QuizContainer's filter: q.year === 'All'
      subject: "Employability Skills", // Map ES -> Employability Skills to match mappedSubject === 'es' (Employability Skills)
      questionGujarati: q.questionGujarati || "",
      questionEnglish: q.questionEnglish || "",
      optionA_Gujarati: optA_Guj,
      optionA_English: optA_Eng,
      optionB_Gujarati: optB_Guj,
      optionB_English: optB_Eng,
      optionC_Gujarati: optC_Guj,
      optionC_English: optC_Eng,
      optionD_Gujarati: optD_Guj,
      optionD_English: optD_Eng,
      correctAnswer: q.correctAnswer || "A",
      figureUrl: q.figureFileName || "",
      hasFigure: !!q.hasFigure,
      isActive: true,
      explanation: q.explanation || "કોઈ સ્પષ્ટીકરણ ઉપલબ્ધ નથી.",
      createdAt: now,
      updatedAt: now
    };

    try {
      await setDoc(doc(db, 'questions', docId), data);
      successCount++;
      if (successCount % 20 === 0 || successCount === esQuestions.length) {
        console.log(`Seeded ${successCount}/${esQuestions.length} questions...`);
      }
    } catch (err) {
      console.error(`Failed to seed question ${docId}:`, err);
      failCount++;
    }
  }

  console.log(`Seeding complete! Successfully seeded ${successCount} questions. Failed: ${failCount}`);
}

main().catch(console.error);

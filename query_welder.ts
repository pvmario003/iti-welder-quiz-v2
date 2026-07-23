import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, where } from 'firebase/firestore';
import * as fs from 'fs';

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId || undefined);

async function main() {
  console.log("Querying Welder questions in Firestore...");
  const qRef = collection(db, 'questions');
  
  const allWelderQuery = query(qRef, where('trade', '==', 'Welder'));
  const allWelderSnap = await getDocs(allWelderQuery);
  console.log(`Total Welder questions in Firestore: ${allWelderSnap.size}`);

  const figWelderQuery = query(qRef, where('trade', '==', 'Welder'), where('hasFigure', '==', true));
  const figWelderSnap = await getDocs(figWelderQuery);
  console.log(`Total Welder questions with figures: ${figWelderSnap.size}`);
  
  const figuresList: string[] = [];
  figWelderSnap.forEach(doc => {
    const data = doc.data();
    figuresList.push(`${doc.id} (qNum: ${data.questionNumber}) => figureUrl: "${data.figureUrl}"`);
  });
  
  console.log("All Welder Questions with Figures:");
  console.log(figuresList.sort().join("\n"));
}

main().catch(console.error);

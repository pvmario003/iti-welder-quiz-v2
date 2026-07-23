import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, limit, query } from 'firebase/firestore';
import * as fs from 'fs';

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));

const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId || undefined);

async function main() {
  console.log("Checking collections...");
  try {
    const qSnap = await getDocs(query(collection(db, 'questions'), limit(5)));
    console.log("questions collection exists, size:", qSnap.size);
    qSnap.forEach(doc => {
      console.log(doc.id, doc.data());
    });
  } catch (err) {
    console.error("Error querying 'questions' collection:", err);
  }

  try {
    const qSnap2 = await getDocs(query(collection(db, 'students'), limit(5)));
    console.log("students collection size:", qSnap2.size);
    qSnap2.forEach(doc => {
      console.log(doc.id, doc.data());
    });
  } catch (err) {
    console.error("Error querying 'students' collection:", err);
  }
}

main().catch(console.error);

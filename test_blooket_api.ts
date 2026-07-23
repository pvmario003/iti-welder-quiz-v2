import { GoogleGenAI } from '@google/genai';
import * as fs from 'fs';

async function main() {
  console.log("Fetching Blooket set...");
  try {
    const res = await fetch('https://api.blooket.com/api/games?gameId=6858f66e46fe0cb8b31fdcb8');
    console.log("Status:", res.status);
    if (res.ok) {
      const data = await res.json();
      fs.writeFileSync('blooket_set.json', JSON.stringify(data, null, 2), 'utf8');
      console.log("Set downloaded successfully, keys:", Object.keys(data));
      if (data.questions) {
        console.log("Number of questions in Blooket set:", data.questions.length);
        console.log("First question keys:", Object.keys(data.questions[0]));
        console.log("First question image:", data.questions[0].image);
      }
    } else {
      const text = await res.text();
      console.log("Response text:", text);
    }
  } catch (err) {
    console.error("Error fetching Blooket:", err);
  }
}

main();

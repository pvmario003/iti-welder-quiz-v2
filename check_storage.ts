import { initializeApp } from 'firebase/app';
import { getStorage, ref, listAll } from 'firebase/storage';
import * as fs from 'fs';

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const storage = getStorage(app);

async function main() {
  console.log("Connecting to Firebase Storage bucket:", config.storageBucket);
  try {
    const rootRef = ref(storage, '');
    const res = await listAll(rootRef);
    console.log("Root Folders found:", res.prefixes.map(p => p.name));
    console.log("Root Files found:", res.items.map(i => i.name));
    
    for (const prefix of res.prefixes) {
      console.log(`Listing files under folder: ${prefix.name}`);
      const folderRef = ref(storage, prefix.name);
      const folderRes = await listAll(folderRef);
      console.log(`Files under ${prefix.name}:`, folderRes.items.map(i => i.name));
    }
  } catch (err) {
    console.error("Error listing storage files:", err);
  }
  process.exit(0);
}

main().catch(console.error);

import { initializeApp } from 'firebase/app';
import { getStorage, ref, listAll } from 'firebase/storage';
import * as fs from 'fs';

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));

async function testBucket(bucketName: string, index: number) {
  console.log(`\nTesting bucket: "${bucketName}"`);
  const app = initializeApp({ ...config, storageBucket: bucketName }, `app_${index}`);
  const storage = getStorage(app);
  try {
    const rootRef = ref(storage, '');
    const res = await listAll(rootRef);
    console.log(`Successfully connected to "${bucketName}"!`);
    console.log("Root Folders:", res.prefixes.map(p => p.name));
    console.log("Root Files:", res.items.map(i => i.name));
    return true;
  } catch (err: any) {
    console.error(`Failed connecting to "${bucketName}":`, err.message || err);
    return false;
  }
}

async function main() {
  const projId = config.projectId;
  const dbId = config.firestoreDatabaseId;
  const buckets = [
    `${projId}.firebasestorage.app`,
    `${projId}.appspot.com`,
    `gs://${projId}.appspot.com`,
    `${dbId}`,
    `${dbId}.appspot.com`,
    `${dbId}.firebasestorage.app`
  ];
  for (let i = 0; i < buckets.length; i++) {
    await testBucket(buckets[i], i);
  }
}

main().catch(console.error);

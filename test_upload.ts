import { initializeApp } from 'firebase/app';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import * as fs from 'fs';

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const storage = getStorage(app);

async function main() {
  console.log("Testing upload to bucket:", config.storageBucket);
  const data = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]); // mini png header
  const fileRef = ref(storage, `figures/test_${Date.now()}.png`);
  try {
    console.log("Attempting uploadBytes...");
    const uploadResult = await uploadBytes(fileRef, data, { contentType: 'image/png' });
    console.log("Upload completed! Path:", uploadResult.ref.fullPath);
    const url = await getDownloadURL(uploadResult.ref);
    console.log("Download URL:", url);
  } catch (err: any) {
    console.error("Upload error details:");
    console.error("Code:", err.code);
    console.error("Message:", err.message);
    console.error("Status:", err.status_);
    console.error("Server Response:", err.customData?.serverResponse);
  }
}

main().catch(console.error);

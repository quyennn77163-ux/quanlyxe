const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc, updateDoc } = require('firebase/firestore');
require('dotenv').config();

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY || "AIzaSyD62DpN9YawSrSgKv7ggu1Uy_mRBCBOKWs",
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || "applied-approach-4pnh2.firebaseapp.com",
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || "applied-approach-4pnh2",
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || "applied-approach-4pnh2.firebasestorage.app",
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "249274407545",
  appId: process.env.VITE_FIREBASE_APP_ID || "1:249274407545:web:5b1e01519868d3370792a8"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, 'ai-studio-qunlixelxe-32e7ca64-bf24-43ae-80e7-62868c1bd4ca');

async function run() {
  const tRef = doc(db, 'appData', 'trips');
  const tSnap = await getDoc(tRef);
  const trips = tSnap.data().data;
  let modified = false;
  trips.forEach(t => {
    if (t.id === '3cb3e158-24dc-4f3c-8d08-b39b3b90171e' && t.customerName === 'Lý Quốc Quyền') {
      t.customerId = ''; // Revert to empty
      modified = true;
      console.log("Reverted", t.id);
    }
  });
  if (modified) {
    await updateDoc(tRef, { data: trips });
    console.log("Updated db");
  }
  process.exit(0);
}
run();

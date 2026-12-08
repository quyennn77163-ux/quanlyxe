const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc } = require('firebase/firestore');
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
  const data = tSnap.data().data;
  const matches = data.filter(t => t.driver === 'Thắng' && t.date === '2026-08-17');
  console.log("Thang trips 2026-08-17:");
  matches.forEach(t => console.log(t.id, t.customerName, t.customerId));
  process.exit(0);
}
run();

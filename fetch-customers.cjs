const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc } = require('firebase/firestore');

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
  const docRef = doc(db, 'appData', 'customers');
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const data = docSnap.data().data;
    const lqq = data.find(c => c.name.toLowerCase().includes('lý'));
    console.log("Found matches for 'lý':", lqq);
    console.log("All customers:", data.map(c => c.name));
  } else {
    console.log("No data");
  }
}
run();

import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyD62DpN9YawSrSgKv7ggu1Uy_mRBCBOKWs",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "applied-approach-4pnh2.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "applied-approach-4pnh2",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "applied-approach-4pnh2.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "249274407545",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:249274407545:web:5b1e01519868d3370792a8"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, 'ai-studio-qunlixelxe-32e7ca64-bf24-43ae-80e7-62868c1bd4ca');

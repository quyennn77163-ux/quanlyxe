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
  const cRef = doc(db, 'appData', 'customers');
  const tRef = doc(db, 'appData', 'trips');
  
  const [cSnap, tSnap] = await Promise.all([getDoc(cRef), getDoc(tRef)]);
  
  if (!cSnap.exists() || !tSnap.exists()) {
    console.log("Data missing");
    process.exit(0);
  }
  
  const customers = cSnap.data().data;
  const trips = tSnap.data().data;
  
  const lqq = customers.find(c => c.name.toLowerCase().includes('quyền') || c.name.toLowerCase().includes('lý'));
  console.log("Customer found:", lqq?.name, lqq?.id);
  
  if (lqq) {
    let modified = false;
    trips.forEach(t => {
      if (t.driver === 'Thắng' && (!t.customerId || t.customerId === '')) {
         if (t.customerName && t.customerName.toLowerCase().includes('quốc quyền')) {
            t.customerId = lqq.id;
            modified = true;
            console.log("Fixed trip", t.id, t.date, t.customerName);
         } else {
            console.log("Found blank customer id for Thang, name is", t.customerName);
            if (t.customerName && (t.customerName.toLowerCase().includes('lý') || t.customerName.toLowerCase().includes('quốc'))) {
              t.customerId = lqq.id;
              modified = true;
              console.log("Fixed trip using partial match", t.id, t.date, t.customerName);
            }
         }
      }
    });
    
    if (modified) {
      await updateDoc(tRef, { data: trips });
      console.log("Successfully updated trips in DB.");
    } else {
      console.log("No trips matched for updating.");
      // Just list all Thắng trips without customer
      const noCust = trips.filter(t => t.driver === 'Thắng' && !t.customerId);
      console.log("Trips for Thắng without customer:", noCust.map(t => ({date: t.date, name: t.customerName})));
    }
  }
  process.exit(0);
}
run();

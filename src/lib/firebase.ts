// Firebase configuration and initialization
import { initializeApp, getApps } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

// Firebase configuration for TLMS SMK Seksyen 5
const firebaseConfig = {
  apiKey: "AIzaSyD7s1MKrKY-D7khw1D2I5orBZbIT0a0Elg",
  authDomain: "tlms-smk-seksyen5.firebaseapp.com",
  projectId: "tlms-smk-seksyen5",
  storageBucket: "tlms-smk-seksyen5.firebasestorage.app",
  messagingSenderId: "1072638035142",
  appId: "1:1072638035142:web:38cde494dc3ddd0c0d83c7",
  measurementId: "G-5C4BL5S3MR"
};

// Initialize Firebase only once
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Firebase services with optimization
export const auth = getAuth(app);
export const db = getFirestore(app);

// Note: Firestore settings are configured automatically for optimal performance

// Initialize Analytics only on client side
let analytics: any;
if (typeof window !== 'undefined') {
  analytics = getAnalytics(app);
}

export { analytics };
export default app;
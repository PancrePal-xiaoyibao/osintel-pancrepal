import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';

import { getFirestore } from 'firebase/firestore';

const env = (import.meta as any).env;
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: 'osintel-9261e.firebaseapp.com',
  projectId: 'osintel-9261e',
  appId: '1:1023136422221:web:b9f47bb4c9fdc637017f04',
};

// Initialize Firebase app safely
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut };

export { onAuthStateChanged } from 'firebase/auth';
export { doc, onSnapshot, setDoc } from 'firebase/firestore';

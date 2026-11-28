// src/firebaseConfig.ts
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
  measurementId: ""
};

export const CONFIG_STORAGE_KEY = 'firestore-exporter-firebase-config';

export const getFirebaseConfig = (): typeof firebaseConfig => {
  try {
    const saved = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (saved) {
      const config = JSON.parse(saved);
      if (config.apiKey && config.authDomain && config.projectId && config.appId) return { ...firebaseConfig, ...config };
    }
  } catch { /* Use the default configuration if local storage is unavailable or invalid. */ }
  return firebaseConfig;
};

// Configuration changes take effect when the page reloads.
const config = getFirebaseConfig();
const configured = Boolean(config.apiKey.trim() && config.authDomain.trim() && config.projectId.trim() && config.appId.trim());
const app = configured ? initializeApp(config) : null;
const db = app ? getFirestore(app) : null;
const auth = app ? getAuth(app) : null;

export { auth, db, collection, getDocs };

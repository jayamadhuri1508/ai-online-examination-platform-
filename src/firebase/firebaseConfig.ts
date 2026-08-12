/// <reference types="vite/client" />
import { initializeApp, getApp, getApps, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";


const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Check if valid Firebase credentials are provided
const isPlaceholder = (val: any) => {
  if (!val || typeof val !== "string") return true;
  const lower = val.toLowerCase();
  return (
    lower.trim() === "" ||
    lower.includes("placeholder") ||
    lower.includes("your_") ||
    lower.includes("todo") ||
    lower.includes("dummy") ||
    lower === "undefined" ||
    lower === "null" ||
    !val.startsWith("AIzaSy") // Real Firebase/Google API keys always start with AIzaSy
  );
};

const hasValidConfig =
  !isPlaceholder(firebaseConfig.apiKey) &&
  !isPlaceholder(firebaseConfig.projectId) &&
  firebaseConfig.projectId !== "your-project-id";

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let isSimulated = true;

if (hasValidConfig) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
    isSimulated = false;
    console.log("Firebase initialized successfully in production mode.");
  } catch (error) {
    console.warn("Failed to initialize Firebase in production mode, falling back to Simulation mode:", error);
    isSimulated = true;
  }
} else {
  console.log("Firebase configuration missing or incomplete. Initializing in Simulation mode.");
  isSimulated = true;
}

export { app, auth, db, isSimulated };

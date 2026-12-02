import { getApp, getApps, initializeApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore/lite";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);


// Para probar en tu compu sin tocar los datos reales: NEXT_PUBLIC_USE_EMULATORS=1
export const useEmulators = process.env.NEXT_PUBLIC_USE_EMULATORS === "1";

// Firestore "lite": mucho más liviano que el SDK completo (no necesitamos tiempo real).
// Se crea recién al usarlo, así en el panel ya está lista la sesión (Auth) y viaja con cada pedido.
let _db: Firestore | null = null;
export function db() {
  if (!_db) {
    _db = getFirestore(app);
    if (useEmulators) connectFirestoreEmulator(_db, "127.0.0.1", 8080);
  }
  return _db;
}

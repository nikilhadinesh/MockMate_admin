import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

// 🔗 Indha admin project, MockMate main app oda ATHE Firebase project-a
// (athe FIREBASE_PROJECT_ID / CLIENT_EMAIL / PRIVATE_KEY env vars) use pannanum.
// So rendu projects-um ஒரே DB-a operate pannும், data automatically sync aagum.
const initFirebaseAdmin = () => {
  const apps = getApps();
  if (!apps.length) {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      }),
    });
  }
  return { db: getFirestore() };
};

export const { db } = initFirebaseAdmin();

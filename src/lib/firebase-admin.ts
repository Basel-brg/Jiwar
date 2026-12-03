import "server-only";
import { getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";

let cachedAdminApp: App | null = null;

function getAdminApp(): App {
  if (cachedAdminApp !== null) return cachedAdminApp;
  const existing = getApps();
  if (existing.length > 0) {
    cachedAdminApp = existing[0];
    return cachedAdminApp;
  }
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "jiwar-sy-2026";
  cachedAdminApp = initializeApp({ projectId });
  return cachedAdminApp;
}

export function getFirebaseAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

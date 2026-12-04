import "server-only";
import { getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getServerEnv } from "@/lib/env";

let cachedAdminApp: App | null = null;

function getAdminApp(): App {
  if (cachedAdminApp !== null) return cachedAdminApp;
  const existing = getApps();
  if (existing.length > 0) {
    cachedAdminApp = existing[0];
    return cachedAdminApp;
  }
  const { NEXT_PUBLIC_FIREBASE_PROJECT_ID: projectId } = getServerEnv();
  cachedAdminApp = initializeApp({ projectId });
  return cachedAdminApp;
}

export function getFirebaseAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

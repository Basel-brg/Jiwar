"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { getFirebaseClientAuth } from "@/lib/firebase-client";
import { logoutSessionApi } from "./auth-client";

/** Signs out of Firebase (if used) and clears the Jiwar session cookie, then returns home. */
export function useSignOut(onSignedOut?: () => void) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState<boolean>(false);

  const signOutNow = useCallback(async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const fbAuth = getFirebaseClientAuth();
      if (fbAuth !== null) {
        await signOut(fbAuth).catch(() => undefined);
      }
      await logoutSessionApi().catch(() => undefined);
      onSignedOut?.();
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }, [onSignedOut, router, signingOut]);

  return { signOutNow, signingOut };
}

"use client";

import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  type UserCredential,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { firebaseErrorMessage } from "@/lib/firebase/errors";
import {
  saveOnboardingDraft,
  type OnboardingDraft,
  type UserRole,
} from "@/services/users";

type RegistrationDraft = OnboardingDraft & { fullName: string; role: UserRole };

export async function loginWithEmail(email: string, password: string) {
  try {
    return await signInWithEmailAndPassword(
      getFirebaseAuth(),
      email.trim(),
      password,
    );
  } catch (error) {
    throw new Error(
      firebaseErrorMessage(error, "Could not sign in. Please try again."),
    );
  }
}

export async function registerWithEmail(
  email: string,
  password: string,
  draft: RegistrationDraft,
): Promise<{ credential: UserCredential; draftSaved: boolean }> {
  let credential: UserCredential;
  try {
    credential = await createUserWithEmailAndPassword(
      getFirebaseAuth(),
      email.trim(),
      password,
    );
  } catch (error) {
    throw new Error(
      firebaseErrorMessage(error, "Could not create your account."),
    );
  }

  try {
    await updateProfile(credential.user, {
      displayName: draft.fullName.trim(),
    });
  } catch (error) {
    throw new Error(
      firebaseErrorMessage(error, "Could not update your account profile."),
    );
  }

  try {
    await saveOnboardingDraft(credential.user.uid, {
      ...draft,
      fullName: draft.fullName.trim(),
    });
    return { credential, draftSaved: true };
  } catch {
    // Mobile registration intentionally proceeds if the onboarding draft write fails.
    return { credential, draftSaved: false };
  }
}

export async function logout() {
  try {
    await signOut(getFirebaseAuth());
  } catch (error) {
    throw new Error(
      firebaseErrorMessage(error, "Could not sign out. Please try again."),
    );
  }
}

/**
 * Firebase sends its standard reset email. With email-enumeration protection
 * enabled, unknown addresses also resolve successfully, so the UI must not
 * reveal whether an account exists.
 */
export async function sendPasswordReset(email: string) {
  try {
    await sendPasswordResetEmail(getFirebaseAuth(), email.trim());
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: string }).code === "auth/user-not-found"
    )
      return;
    throw new Error(
      firebaseErrorMessage(
        error,
        "Could not send the reset email. Please try again.",
      ),
    );
  }
}

/** Re-authenticates with the current password, then sets a new one. */
export async function changePassword(
  currentPassword: string,
  nextPassword: string,
) {
  const user = getFirebaseAuth().currentUser;
  if (!user?.email) throw new Error("Sign in again to change your password.");
  try {
    await reauthenticateWithCredential(
      user,
      EmailAuthProvider.credential(user.email, currentPassword),
    );
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? (error as { code?: string }).code
        : undefined;
    if (code === "auth/invalid-credential" || code === "auth/wrong-password")
      throw new Error("Your current password is incorrect.");
    throw new Error(
      firebaseErrorMessage(error, "Could not verify your current password."),
    );
  }
  try {
    await updatePassword(user, nextPassword);
  } catch (error) {
    throw new Error(
      firebaseErrorMessage(error, "Could not update your password."),
    );
  }
}

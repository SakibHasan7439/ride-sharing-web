'use client';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type UserCredential,
} from 'firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase/client';
import { firebaseErrorMessage } from '@/lib/firebase/errors';
import { saveOnboardingDraft, type OnboardingDraft, type UserRole } from '@/services/users';

type RegistrationDraft = OnboardingDraft & { fullName: string; role: UserRole };

export async function loginWithEmail(email: string, password: string) {
  try {
    return await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
  } catch (error) {
    throw new Error(firebaseErrorMessage(error, 'Could not sign in. Please try again.'));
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
      getFirebaseAuth(), email.trim(), password,
    );
  } catch (error) {
    throw new Error(firebaseErrorMessage(error, 'Could not create your account.'));
  }

  try {
    await updateProfile(credential.user, { displayName: draft.fullName.trim() });
  } catch (error) {
    throw new Error(firebaseErrorMessage(error, 'Could not update your account profile.'));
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
    throw new Error(firebaseErrorMessage(error, 'Could not sign out. Please try again.'));
  }
}

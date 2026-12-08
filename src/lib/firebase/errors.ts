import { FirebaseError } from "firebase/app";

const KNOWN_MESSAGES: Record<string, string> = {
  "auth/invalid-email": "Enter a valid email address.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/user-not-found": "Email or password is incorrect.",
  "auth/wrong-password": "Email or password is incorrect.",
  "auth/invalid-credential": "Email or password is incorrect.",
  "auth/email-already-in-use": "An account with this email already exists.",
  "auth/weak-password": "Password is too weak.",
  "auth/too-many-requests": "Too many attempts. Try again shortly.",
  "auth/network-request-failed": "Network error. Check your connection.",
  "auth/operation-not-allowed": "Email and password sign-in is not enabled.",
  "database/permission-denied":
    "Firebase blocked this request. Check the Realtime Database rules.",
  PERMISSION_DENIED:
    "Firebase blocked this request. Check the Realtime Database rules.",
  NETWORK_ERROR: "Could not reach Firebase. Check your connection.",
};

export class FirebaseOperationError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "FirebaseOperationError";
    this.code = code;
  }
}

function errorCode(error: unknown): string | undefined {
  if (error instanceof FirebaseError) return error.code;
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === "string") return code;
  }
  return undefined;
}

export function firebaseErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  const code = errorCode(error);
  if (code && KNOWN_MESSAGES[code]) return KNOWN_MESSAGES[code];
  if (error instanceof FirebaseOperationError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function toFirebaseOperationError(
  error: unknown,
  fallback: string,
): FirebaseOperationError {
  if (error instanceof FirebaseOperationError) return error;
  const code = errorCode(error);
  return new FirebaseOperationError(
    firebaseErrorMessage(error, fallback),
    code,
    error instanceof Error ? { cause: error } : undefined,
  );
}

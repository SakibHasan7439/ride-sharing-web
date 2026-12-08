"use client";

import {
  FirebaseError,
  getApps,
  initializeApp,
  type FirebaseApp,
} from "firebase/app";
import {
  browserLocalPersistence,
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from "firebase/auth";
import { getDatabase, type Database } from "firebase/database";

let appInstance: FirebaseApp | undefined;
let authInstance: Auth | undefined;
let databaseInstance: Database | undefined;

function assertBrowser() {
  if (typeof window === "undefined") {
    throw new Error(
      "Firebase browser services can only be used in the browser.",
    );
  }
}

function readFirebaseConfig() {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
  };

  const missing = Object.entries(config)
    .filter(([key, value]) => key !== "measurementId" && !value?.trim())
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(
      `Firebase configuration is missing: ${missing.join(", ")}. Copy web/.env.example to web/.env.local and fill in the existing Firebase web app settings.`,
    );
  }

  return config;
}

export function getFirebaseApp(): FirebaseApp {
  assertBrowser();
  if (appInstance) return appInstance;

  const existing = getApps().find((app) => app.name === "[DEFAULT]");
  appInstance = existing ?? initializeApp(readFirebaseConfig());
  return appInstance;
}

export function getFirebaseAuth(): Auth {
  assertBrowser();
  if (authInstance) return authInstance;

  const app = getFirebaseApp();
  try {
    authInstance = initializeAuth(app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
    });
  } catch (error) {
    if (
      error instanceof FirebaseError &&
      error.code === "auth/already-initialized"
    ) {
      authInstance = getAuth(app);
    } else {
      throw error;
    }
  }

  return authInstance;
}

export function getRealtimeDatabase(): Database {
  assertBrowser();
  databaseInstance ??= getDatabase(getFirebaseApp());
  return databaseInstance;
}

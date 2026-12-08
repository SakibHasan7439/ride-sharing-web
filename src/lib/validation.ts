import { z } from "zod";

/** Validation rules shared by auth, onboarding and profile forms (same rules as the mobile app). */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_PATTERN = /^\+?\d{8,15}$/;

export const emailField = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .regex(EMAIL_PATTERN, "Enter a valid email address.");
export const fullNameField = z
  .string()
  .trim()
  .min(2, "Enter your full name (2 to 80 characters).")
  .max(80, "Enter your full name (2 to 80 characters).");
export const phoneField = z
  .string()
  .trim()
  .regex(
    PHONE_PATTERN,
    "Enter a valid phone number, digits only, e.g. +8801712345678.",
  );
export const newPasswordField = z
  .string()
  .min(8, "Use at least 8 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const passwordChecks = [
  {
    label: "At least 8 characters",
    test: (value: string) => value.length >= 8,
  },
  { label: "A letter", test: (value: string) => /[A-Za-z]/.test(value) },
  { label: "A number", test: (value: string) => /[0-9]/.test(value) },
];

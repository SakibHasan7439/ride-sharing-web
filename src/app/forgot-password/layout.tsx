import type { Metadata } from "next";

export const metadata: Metadata = { title: "Reset your password" };

export default function ResetYourPasswordLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

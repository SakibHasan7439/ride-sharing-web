import type { Metadata } from "next";

export const metadata: Metadata = { title: "Create your account" };

export default function CreateYourAccountLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

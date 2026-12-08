import type { Metadata } from "next";

export const metadata: Metadata = { title: "Saved places" };

export default function SavedPlacesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

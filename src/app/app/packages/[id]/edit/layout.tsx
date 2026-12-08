import type { Metadata } from "next";

export const metadata: Metadata = { title: "Edit package" };

export default function EditPackageLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

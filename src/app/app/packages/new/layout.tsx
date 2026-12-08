import type { Metadata } from "next";

export const metadata: Metadata = { title: "Create a package" };

export default function CreateAPackageLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

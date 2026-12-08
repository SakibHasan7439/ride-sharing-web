import type { Metadata } from "next";
import { siteName } from "@/lib/site";

// Nested layouts below set their own titles, so this segment re-declares the site template for them.
export const metadata: Metadata = {
  title: { default: "Package details", template: `%s · ${siteName}` },
};

export default function PackageDetailsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

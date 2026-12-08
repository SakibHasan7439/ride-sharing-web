import type { Metadata } from "next";
import { AppGate } from "@/components/app/AppGate";
import { siteName } from "@/lib/site";

export const metadata: Metadata = {
  title: { default: "Home", template: `%s · ${siteName}` },
  robots: { index: false, follow: false },
};

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AppGate>{children}</AppGate>;
}

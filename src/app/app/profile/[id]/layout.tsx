import type { Metadata } from "next";

export const metadata: Metadata = { title: "Member profile" };

export default function MemberProfileLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

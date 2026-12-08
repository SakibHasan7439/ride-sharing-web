import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ride requests" };

export default function RideRequestsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}

import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/providers/AuthProvider';
import { SessionProvider } from '@/providers/SessionProvider';

export const metadata: Metadata = {
  title: 'Jatriya · Your journey, together',
  description: 'Sign in to your Jatriya account.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><AuthProvider><SessionProvider>{children}</SessionProvider></AuthProvider></body>
    </html>
  );
}

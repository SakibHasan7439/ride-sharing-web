import Link from 'next/link';
import type { ReactNode } from 'react';

export function AuthLayout({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <main className="auth-page">
      <div className="auth-brand"><span className="brand-mark">J</span><span>Jatriya</span></div>
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-heading">
          <p className="eyebrow">Your journey, together</p>
          <h1 id="auth-title">{title}</h1>
          <p className="auth-description">{description}</p>
        </div>
        {children}
        <div className="auth-footer">{footer}</div>
      </section>
      <p className="auth-caption">A simpler way to get where you’re going.</p>
    </main>
  );
}

export function BrandHomeLink() {
  return <Link href="/" className="brand-home">Jatriya</Link>;
}

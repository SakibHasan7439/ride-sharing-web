'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useAuth } from '@/providers/AuthProvider';
import { firebaseErrorMessage } from '@/lib/firebase/errors';
import { loginWithEmail } from '@/services/auth';

export default function LoginPage() {
  const { user, isReady, error: authError } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { if (isReady && user) router.replace('/app'); }, [isReady, user, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    setSubmitting(true);
    try { await loginWithEmail(email, password); router.replace('/app'); }
    catch (cause) { setError(firebaseErrorMessage(cause, 'Could not sign in. Please try again.')); }
    finally { setSubmitting(false); }
  }

  return <AuthLayout title="Welcome back" description="Sign in to continue to your Jatriya account." footer={<>New to Jatriya? <Link href="/register">Create an account</Link></>}>
    {(authError || error) && <p className="error-text" role="alert">{error ?? authError}</p>}
    <form className="auth-form" onSubmit={submit} noValidate>
      <label className="field-label" htmlFor="email">Email address</label>
      <input id="email" name="email" type="email" autoComplete="email" autoFocus required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
      <div className="field-row"><label className="field-label" htmlFor="password">Password</label><span className="field-hint">At least 8 characters</span></div>
      <input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" />
      <button className="primary-button" type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Log in'}<span aria-hidden="true">→</span></button>
    </form>
  </AuthLayout>;
}

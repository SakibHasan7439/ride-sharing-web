'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useAuth } from '@/providers/AuthProvider';
import { firebaseErrorMessage } from '@/lib/firebase/errors';
import { registerWithEmail } from '@/services/auth';
import type { UserRole } from '@/services/users';

export default function RegisterPage() {
  const { user, isReady } = useAuth();
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole | ''>('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { if (isReady && user) router.replace('/app'); }, [isReady, user, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const cleanName = fullName.trim();
    if (cleanName.length < 2 || cleanName.length > 80) return setError('Enter your full name (2 to 80 characters).');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.');
    if (!role) return setError('Pick passenger or driver before creating an account.');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return setError('Use at least 8 characters, including a letter and a number.');
    if (password !== confirmPassword) return setError('Passwords do not match.');
    setSubmitting(true);
    try {
      const result = await registerWithEmail(email, password, { fullName: cleanName, role });
      sessionStorage.setItem('jatriya:draft-saved', String(result.draftSaved));
      router.replace('/app');
    } catch (cause) { setError(firebaseErrorMessage(cause, 'Could not create your account.')); }
    finally { setSubmitting(false); }
  }

  return <AuthLayout title="Create your account" description="A few details to get your Jatriya journey started." footer={<>Already have an account? <Link href="/login">Log in</Link></>}>
    {error && <p className="error-text" role="alert">{error}</p>}
    <form className="auth-form" onSubmit={submit} noValidate>
      <label className="field-label" htmlFor="fullName">Full name</label>
      <input id="fullName" name="name" autoComplete="name" autoFocus required minLength={2} maxLength={80} value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your full name" />
      <label className="field-label" htmlFor="email">Email address</label>
      <input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
      <fieldset className="role-picker"><legend className="field-label">I’m joining as</legend>
        <label className={`role-option ${role === 'passenger' ? 'selected' : ''}`}><input type="radio" name="role" value="passenger" checked={role === 'passenger'} onChange={() => setRole('passenger')} /><span><strong>Passenger</strong><small>Find a ride</small></span></label>
        <label className={`role-option ${role === 'driver' ? 'selected' : ''}`}><input type="radio" name="role" value="driver" checked={role === 'driver'} onChange={() => setRole('driver')} /><span><strong>Driver</strong><small>Offer a ride</small></span></label>
      </fieldset>
      <label className="field-label" htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
      <label className="field-label" htmlFor="confirmPassword">Confirm password</label>
      <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter it again" />
      <button className="primary-button" type="submit" disabled={submitting}>{submitting ? 'Creating account…' : 'Create account'}<span aria-hidden="true">→</span></button>
      <p className="legal-copy">By continuing you agree to Jatriya Terms &amp; Privacy.</p>
    </form>
  </AuthLayout>;
}

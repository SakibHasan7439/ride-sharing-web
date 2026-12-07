'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/providers/AuthProvider';
import { useSession } from '@/providers/SessionProvider';

export default function PersonalOnboardingPage() {
  const { user } = useAuth();
  const { draft, updateDraft, completeOnboarding } = useSession();
  const router = useRouter();
  const driver = draft.role === 'driver';
  const [fullName,setFullName]=useState(draft.fullName || user?.displayName || '');
  const [phone,setPhone]=useState(draft.phone || '');
  const [licenseNumber,setLicenseNumber]=useState(draft.licenseNumber || '');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setError('');const name=fullName.trim(),mobile=phone.trim();if(name.length<2||name.length>80)return setError('Enter your full name (2 to 80 characters).');if(!/^\+?\d{8,15}$/.test(mobile))return setError('Enter a valid phone number.');if(driver&&(licenseNumber.trim().length<5||licenseNumber.trim().length>40))return setError('Enter a valid driving license number.');const next={...draft,fullName:name,phone:mobile,licenseNumber:driver?licenseNumber.trim():undefined};updateDraft(next);if(driver){router.push('/onboarding/vehicle');return;}setBusy(true);try{await completeOnboarding({uid:user!.uid,role:'passenger',fullName:name,phone:mobile,email:user?.email||''});router.replace('/app');}catch(cause){setError(cause instanceof Error?cause.message:'Could not save your profile.');}finally{setBusy(false);}}
  return <section className="onboarding-card"><p className="eyebrow">{driver?'Step 3 of 4 · Driver':'Step 2 of 2 · Passenger'}</p><h1>Your details</h1><p className="auth-description">Add the details needed to finish setting up your account.</p><form className="auth-form" onSubmit={submit}><label className="field-label" htmlFor="fullName">Full name</label><input id="fullName" minLength={2} maxLength={80} required value={fullName} onChange={e=>setFullName(e.target.value)}/><label className="field-label" htmlFor="phone">Phone number</label><input id="phone" type="tel" autoComplete="tel" placeholder="+8801…" required value={phone} onChange={e=>setPhone(e.target.value)}/>{driver&&<><label className="field-label" htmlFor="license">Driving license number</label><input id="license" required minLength={5} maxLength={40} value={licenseNumber} onChange={e=>setLicenseNumber(e.target.value)}/></>}{error&&<p className="error-text" role="alert">{error}</p>}<button className="primary-button" disabled={busy}>{busy?'Saving…':driver?'Continue':'Finish profile'}<span>→</span></button></form></section>;
}

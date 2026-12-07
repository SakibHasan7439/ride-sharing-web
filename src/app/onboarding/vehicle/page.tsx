'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/providers/AuthProvider';
import { useSession } from '@/providers/SessionProvider';

export default function VehicleOnboardingPage() {
  const router=useRouter();
  const { user }=useAuth(); const {draft,completeOnboarding}=useSession(); const [makeModel,setMakeModel]=useState(draft.vehicle?.makeModel||'');const [color,setColor]=useState(draft.vehicle?.color||'');const [plate,setPlate]=useState(draft.vehicle?.plate||'');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setError('');if(makeModel.trim().length<2||makeModel.trim().length>80)return setError('Enter make and model.');if(color.trim().length<2||color.trim().length>40)return setError('Enter the vehicle color.');if(plate.trim().length<3||plate.trim().length>30)return setError('Enter the plate number.');if(!draft.fullName||!draft.phone||!draft.role||!draft.vehicleType||!draft.licenseNumber)return setError('Complete the earlier steps first.');setBusy(true);try{await completeOnboarding({uid:user!.uid,role:'driver',fullName:draft.fullName,phone:draft.phone,email:user?.email||'',licenseNumber:draft.licenseNumber,vehicleType:draft.vehicleType,vehicle:{makeModel:makeModel.trim(),color:color.trim(),plate:plate.trim()}});router.replace('/app');}catch(cause){setError(cause instanceof Error?cause.message:'Could not save your profile.');}finally{setBusy(false);}}
  return <section className="onboarding-card"><p className="eyebrow">Step 4 of 4 · Driver</p><h1>Tell us about your vehicle</h1><p className="auth-description">These details help passengers recognize your ride.</p><form className="auth-form" onSubmit={submit}><label className="field-label" htmlFor="model">Make and model</label><input id="model" required minLength={2} maxLength={80} value={makeModel} onChange={e=>setMakeModel(e.target.value)}/><label className="field-label" htmlFor="color">Color</label><input id="color" required minLength={2} maxLength={40} value={color} onChange={e=>setColor(e.target.value)}/><label className="field-label" htmlFor="plate">Plate number</label><input id="plate" required minLength={3} maxLength={30} value={plate} onChange={e=>setPlate(e.target.value)}/>{error&&<p className="error-text" role="alert">{error}</p>}<button className="primary-button" disabled={busy}>{busy?'Saving…':'Complete profile'}<span>→</span></button></form></section>;
}

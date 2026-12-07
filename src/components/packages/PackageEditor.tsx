'use client';

import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Save } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlaceSearch } from '@/components/places/PlaceSearch';
import { RouteMap } from '@/components/map/RouteMap';
import { WeekdayPicker } from '@/components/packages/WeekdayPicker';
import { useSession } from '@/providers/SessionProvider';
import type { Place } from '@/types/geo';
import type { RidePackage, TripType, Weekday } from '@/types/ride';

const schema=z.object({tripType:z.enum(['going','coming','round_trip']),goingTime:z.string(),comingTime:z.string(),packageLength:z.enum(['weekly','days_15','monthly']),price:z.coerce.number().finite().positive('Enter a weekly price greater than 0.'),seats:z.coerce.number().int().min(1,'Enter at least 1 seat.'),startOffset:z.enum(['0','1','7'])});
type FormValues=z.output<typeof schema>;
function startOfLocalDay(offset:number){const day=new Date();day.setHours(0,0,0,0);day.setDate(day.getDate()+offset);return day.getTime();}

export function PackageEditor({initial}:{initial?:RidePackage}){
  const router=useRouter();
  const{createPackage,updatePackage}=useSession();const[from,setFrom]=useState<Place|null>(initial?.from||null);const[to,setTo]=useState<Place|null>(initial?.to||null);const[weekdays,setWeekdays]=useState<Weekday[]>(initial?.weekdays||['mon','tue','wed','thu','fri']);const[error,setError]=useState('');const[busy,setBusy]=useState(false);
  const{register,handleSubmit,watch,formState:{errors}}=useForm<z.input<typeof schema>, unknown, FormValues>({resolver:zodResolver(schema),defaultValues:{tripType:initial?.tripType||'round_trip',goingTime:initial?.goingTime||'08:30',comingTime:initial?.comingTime||'18:00',packageLength:initial?.packageLength||'monthly',price:initial?.pricePerWeek||5000,seats:initial?.seats||3,startOffset:'0'}});
  const tripType=watch('tripType');
  async function submit(values:FormValues){setError('');if(!from||!to)return setError('Pick both From and To.');if(from.id===to.id)return setError('From and To need to be different.');if(!weekdays.length)return setError('Pick at least one day.');const needsGoing=tripType==='going'||tripType==='round_trip';const needsComing=tripType==='coming'||tripType==='round_trip';const startsAt=initial?.startsAt??startOfLocalDay(Number(values.startOffset));setBusy(true);try{const payload={from,to,tripType,goingTime:needsGoing?values.goingTime:undefined,comingTime:needsComing?values.comingTime:undefined,weekdays,packageLength:values.packageLength,pricePerWeek:values.price,seats:values.seats,startsAt};if(initial)await updatePackage(initial.id,payload);else await createPackage(payload);router.replace(initial?`/app/packages/${initial.id}`:'/app/packages');}catch(cause){setError(cause instanceof Error?cause.message:'Could not save your package.');}finally{setBusy(false);}}
  return <div className="stack"><div className="page-heading"><div><p className="page-kicker">Driver package</p><h1>{initial?'Edit package':'Create a package'}</h1><p>Share a recurring route, schedule and price per week.</p></div><Link href={initial?`/app/packages/${initial.id}`:'/app/packages'} className="secondary-button"><ArrowLeft size={15}/> Back</Link></div>
    <form className="surface-card form-grid" onSubmit={(event:FormEvent<HTMLFormElement>)=>void handleSubmit(submit)(event)} noValidate><div className="form-field full"><div className="segmented-control">{(['going','coming','round_trip'] as TripType[]).map(value=><label className="segment-choice" key={value}><input type="radio" value={value} {...register('tripType')}/><span>{value==='round_trip'?'Round trip':value==='going'?'Going':'Coming'}</span></label>)}</div></div>
      <div className="form-field"><PlaceSearch label="From" value={from} onChange={setFrom}/></div><div className="form-field"><PlaceSearch label="To" value={to} onChange={setTo}/></div><div className="form-field full"><RouteMap places={[from,to].filter((item):item is Place=>Boolean(item))}/></div>
      {(tripType==='going'||tripType==='round_trip')&&<div className="form-field"><label htmlFor="goingTime">Going time</label><input id="goingTime" type="time" {...register('goingTime')}/></div>}{(tripType==='coming'||tripType==='round_trip')&&<div className="form-field"><label htmlFor="comingTime">Coming time</label><input id="comingTime" type="time" {...register('comingTime')}/></div>}
      <div className="form-field full"><label>Which days</label><WeekdayPicker value={weekdays} onChange={setWeekdays}/></div><div className="form-field"><label htmlFor="length">Package length</label><select id="length" className="web-select" {...register('packageLength')}><option value="weekly">Weekly (7 days)</option><option value="days_15">15 days</option><option value="monthly">Monthly (30 days)</option></select></div><div className="form-field"><label htmlFor="startOffset">Start date</label><select id="startOffset" className="web-select" disabled={Boolean(initial)} {...register('startOffset')}><option value="0">Today</option><option value="1">Tomorrow</option><option value="7">In 7 days</option></select></div><div className="form-field"><label htmlFor="price">Price per week (৳)</label><input id="price" type="number" min="1" step="1" {...register('price')}/>{errors.price&&<small className="form-error">{errors.price.message}</small>}</div><div className="form-field"><label htmlFor="seats">Available seats</label><input id="seats" type="number" min="1" max="6" step="1" {...register('seats')}/>{errors.seats&&<small className="form-error">{errors.seats.message}</small>}</div>
      {error&&<p className="error-text form-field full" role="alert">{error}</p>}<div className="form-field full"><button className="primary-button" disabled={busy}>{busy?'Saving package…':initial?'Save changes':'Publish package'}<Save size={16}/></button></div><p className="muted-copy form-field full">Packages are visible to passengers. Pausing or ending a package updates active requests and reserved seats using the existing rules.</p>
    </form>
  </div>;
}

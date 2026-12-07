'use client';

import type { Weekday } from '@/types/ride';

const days:Array<{id:Weekday;short:string;label:string}>=[{id:'mon',short:'M',label:'Monday'},{id:'tue',short:'T',label:'Tuesday'},{id:'wed',short:'W',label:'Wednesday'},{id:'thu',short:'T',label:'Thursday'},{id:'fri',short:'F',label:'Friday'},{id:'sat',short:'S',label:'Saturday'},{id:'sun',short:'S',label:'Sunday'}];
export function WeekdayPicker({value,onChange}:{value:Weekday[];onChange:(days:Weekday[])=>void}){return <div className="weekday-picker" role="group" aria-label="Select weekdays">{days.map((day,index)=><button key={day.id} type="button" aria-pressed={value.includes(day.id)} aria-label={day.label} title={day.label} className={`weekday-button ${value.includes(day.id)?'weekday-selected':''}`} onClick={()=>onChange(value.includes(day.id)?value.filter(d=>d!==day.id):[...value,day.id])}>{day.short}<span className="weekday-number">{index+1}</span></button>)}</div>;}

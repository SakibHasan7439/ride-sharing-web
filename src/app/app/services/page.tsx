'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MapPin, Trash2 } from 'lucide-react';
import { PlaceSearch } from '@/components/places/PlaceSearch';
import { useSavedPlaces } from '@/hooks/useSavedPlaces';
import type { Place } from '@/types/geo';
import type { SavedPlaceKind } from '@/types/savedPlace';

export default function ServicesPage() {
  const saved = useSavedPlaces();
  const [place, setPlace] = useState<Place | null>(null);
  const [label, setLabel] = useState('');
  const [kind, setKind] = useState<SavedPlaceKind>('shortcut');
  const [error, setError] = useState('');
  const rows = [saved.home, saved.work, ...saved.shortcuts].filter(Boolean);
  async function add() {
    if (!place) return setError('Choose a place first.');
    try { await saved.save({ kind, place, label }); setPlace(null); setLabel(''); setError(''); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save this place.'); }
  }
  return <>
    <div className="page-heading"><div><p className="page-kicker">Quick access</p><h1>Saved places</h1><p>Save regular destinations on this browser for faster booking.</p></div><Link className="secondary-button" href="/app">Back to dashboard</Link></div>
    <div className="content-grid"><section className="surface-card"><h2>Add a place</h2><div className="stack"><div className="form-field"><label htmlFor="place-kind">Save as</label><select id="place-kind" className="web-select" value={kind} onChange={e=>setKind(e.target.value as SavedPlaceKind)}><option value="home">Home</option><option value="work">Work</option><option value="shortcut">Frequent destination</option></select></div><PlaceSearch label="Place" value={place} onChange={setPlace}/>{kind==='shortcut'&&<div className="form-field"><label htmlFor="place-label">Label (optional)</label><input id="place-label" className="web-select" value={label} onChange={e=>setLabel(e.target.value)} placeholder={place?.name||'e.g. School'}/></div>}{error&&<p role="alert" className="form-error">{error}</p>}<button className="primary-button" onClick={()=>void add()}>Save place</button></div></section><section className="surface-card"><h2>Your places</h2>{!saved.ready?<p className="subtle">Loading saved places…</p>:rows.length===0?<div className="empty-state"><strong>No saved places yet</strong><p>Your saved places stay in this browser and use the existing saved-place format.</p></div>:<div className="item-list">{rows.map(row=>row&&<div className="data-row" key={row.id}><span className="data-row-main"><strong><MapPin size={14}/> {row.label}</strong><small>{row.place.subtitle}</small></span><button className="secondary-button danger-button" aria-label={`Remove ${row.label}`} onClick={()=>void saved.remove(row.id)}><Trash2 size={15}/> Remove</button></div>)}</div>}</section></div>
  </>;
}

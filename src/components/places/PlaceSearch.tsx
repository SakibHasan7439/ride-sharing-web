'use client';
/* eslint-disable react-hooks/set-state-in-effect -- synchronize the input with its controlled Place value and clear stale suggestions. */

import { LocateFixed, MapPin, Search, Star } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { LatLng as GeoCoordinate, Place } from '@/types/geo';
import type { SavedPlace } from '@/types/savedPlace';
import { loadGoogleMaps, type PlacePredictionObject } from '@/lib/google/maps';
import { useSavedPlaces } from '@/hooks/useSavedPlaces';
import { packagePlacePresets } from '@/constants/placePresets';

export function PlaceSearch({ label, value, onChange, placeholder = 'Search a place in Dhaka' }: { label: string; value: Place | null; onChange: (place: Place | null) => void; placeholder?: string }) {
  const { home, work, shortcuts } = useSavedPlaces();
  const [query,setQuery]=useState(value?.name || '');
  const [predictions,setPredictions]=useState<Array<{ key:string; text:string; secondary:string; pick:()=>Promise<Place> }>>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const session=useRef<object|null>(null);
  const requestNo=useRef(0);
  const saved=useMemo(()=>[home,work,...shortcuts].filter((item):item is SavedPlace=>Boolean(item)),[home,work,shortcuts]);

  useEffect(()=>{setQuery(value?.name || '');},[value?.id,value?.name]);
  useEffect(()=>{
    const q=query.trim(); if(q.length<2){setPredictions([]);return;}
    const current=++requestNo.current;
    const timer=setTimeout(async()=>{
      setBusy(true);setError('');
      try{
        const maps=await loadGoogleMaps();
        const libs=await maps.importLibrary('places') as {AutocompleteSessionToken:new()=>object;AutocompleteSuggestion:{fetchAutocompleteSuggestions:(request:Record<string,unknown>)=>Promise<{suggestions?:Array<{placePrediction?:PlacePredictionObject}>}>}};
        session.current ||= new libs.AutocompleteSessionToken();
        const result=await libs.AutocompleteSuggestion.fetchAutocompleteSuggestions({input:q,language:'en',region:'bd',includedRegionCodes:['bd'],locationBias:{center:{lat:23.7806,lng:90.407},radius:35000},sessionToken:session.current});
        if(current!==requestNo.current)return;
        setPredictions((result.suggestions||[]).flatMap((item)=>{
          const prediction=item.placePrediction;if(!prediction)return[];
          const text=prediction.text?.text||prediction.structuredFormat?.mainText?.text||'';
          return [{key:prediction.placeId||`${text}-${Math.random()}`,text,secondary:prediction.structuredFormat?.secondaryText?.text||'',pick:async()=>{const place=prediction.toPlace();await place.fetchFields({fields:['id','displayName','formattedAddress','location']});const loc=place.location;if(!loc)throw new Error('Place location is not available.');return{id:place.id||prediction.placeId||text,name:place.displayName||text,subtitle:place.formattedAddress||text,coordinate:{latitude:loc.lat(),longitude:loc.lng()}} as Place;}}];
        }));
      }catch(cause){if(current===requestNo.current)setError(cause instanceof Error?cause.message:'Place search is unavailable.');}
      finally{if(current===requestNo.current)setBusy(false);}
    },300);
    return()=>clearTimeout(timer);
  },[query]);

  async function choosePrediction(pick:()=>Promise<Place>){try{const place=await pick();onChange(place);setQuery(place.name);setPredictions([]);session.current=null;setError('');}catch(cause){setError(cause instanceof Error?cause.message:'Could not select that place.');}}
  function choosePreset(place:Place){onChange(place);setQuery(place.name);setPredictions([]);}
  function useCurrentLocation(){if(!navigator.geolocation){setError('Location is not available in this browser.');return;}setBusy(true);navigator.geolocation.getCurrentPosition((position)=>{const coordinate={latitude:position.coords.latitude,longitude:position.coords.longitude} as GeoCoordinate;const url=`https://maps.google.com/?q=${coordinate.latitude},${coordinate.longitude}`;onChange({id:`browser_${coordinate.latitude.toFixed(5)}_${coordinate.longitude.toFixed(5)}`,name:'Current location',subtitle:url,coordinate});setQuery('Current location');setBusy(false);},(reason)=>{setError(reason.message||'Could not access your location.');setBusy(false);},{enableHighAccuracy:true,timeout:10000,maximumAge:30000});}

  return <div className="place-search"><label className="field-label">{label}</label><div className="place-search-wrap"><Search size={17}/><input value={query} onChange={(e)=>{setQuery(e.target.value);if(!e.target.value)onChange(null);}} placeholder={placeholder} autoComplete="off" aria-label={label}/><button className="locate-button" type="button" aria-label="Use current location" onClick={useCurrentLocation} disabled={busy}><LocateFixed size={16}/></button></div>
    {busy&&<p className="search-note">Searching places…</p>}{error&&<p className="form-error">{error}</p>}
    {!value&&query.trim().length<2&&saved.length>0&&<div className="saved-place-suggestions">{saved.map((row)=><button key={row.id} type="button" className="suggestion-row" onClick={()=>choosePreset(row.place)}><Star size={14}/><span><strong>{row.label}</strong><small>{row.place.subtitle}</small></span></button>)}</div>}
    {predictions.length>0&&<div className="place-predictions" role="listbox">{predictions.map((item)=><button type="button" role="option" aria-selected="false" className="suggestion-row" key={item.key} onClick={()=>void choosePrediction(item.pick)}><MapPin size={15}/><span><strong>{item.text}</strong><small>{item.secondary}</small></span></button>)}</div>}
    {!value&&query.length>0&&query.length<2&&<div className="place-presets">{packagePlacePresets.filter(place=>`${place.name} ${place.subtitle}`.toLowerCase().includes(query.toLowerCase())).slice(0,3).map(place=><button type="button" key={place.id} className="preset-chip" onClick={()=>choosePreset(place)}>{place.name}</button>)}</div>}
  </div>;
}

'use client';
/* eslint-disable react-hooks/set-state-in-effect -- clear stale route overlays when a new route is requested. */

import { MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { LatLng, Place } from '@/types/geo';
import { loadGoogleMaps, type GoogleOverlay, type GoogleMapObject, type MapsNamespace } from '@/lib/google/maps';

export function RouteMap({ places, route, height = 260 }: { places: Place[]; route?: LatLng[]; height?: number }) {
  const host=useRef<HTMLDivElement>(null);
  const map=useRef<GoogleMapObject|null>(null);
  const overlays=useRef<GoogleOverlay[]>([]);
  const [error,setError]=useState('');
  const [computedRoute,setComputedRoute]=useState<LatLng[]>([]);
  const [routeLabel,setRouteLabel]=useState('');
  const latitude=places[0]?.coordinate.latitude;
  const longitude=places[0]?.coordinate.longitude;
  const center=latitude==null||longitude==null?undefined:{latitude,longitude};

  useEffect(()=>{
    let active=true;
    if(!host.current||latitude==null||longitude==null)return;
    loadGoogleMaps().then((maps)=>{
      if(!active||!host.current)return;
      map.current=new maps.Map(host.current,{center:{lat:latitude,lng:longitude},zoom:12,mapTypeControl:false,streetViewControl:false,fullscreenControl:false,gestureHandling:'cooperative'});
      setError('');
    }).catch((cause)=>{if(active)setError(cause instanceof Error?cause.message:'Map is unavailable.');});
    return()=>{active=false;overlays.current.forEach(item=>item.setMap(null));overlays.current=[];map.current=null;};
  },[latitude,longitude]);

  useEffect(()=>{
    let active=true;
    setComputedRoute([]);setRouteLabel('');
    if(places.length<2)return;
    loadGoogleMaps().then(async(maps)=>{
      const library=await maps.importLibrary('routes') as {Route?:NonNullable<MapsNamespace['Route']>};
      const routeApi=library.Route??maps.Route;
      if(!routeApi)throw new Error('Google Routes is not available for this key.');
      const result=await routeApi.computeRoutes({origin:{lat:places[0].coordinate.latitude,lng:places[0].coordinate.longitude},destination:{lat:places[1].coordinate.latitude,lng:places[1].coordinate.longitude},travelMode:'DRIVING',fields:['path','distanceMeters','durationMillis']});
      const route=result.routes?.[0];
      if(!route?.path?.length)throw new Error('No driving route was found.');
      if(active){setComputedRoute(route.path.map(point=>({latitude:point.lat(),longitude:point.lng()})));if(route.distanceMeters!=null)setRouteLabel(`${(route.distanceMeters/1000).toFixed(1)} km${route.durationMillis!=null?` · ${Math.round(route.durationMillis/60000)} min`:''}`);}
    }).catch((cause)=>{if(active)setError(cause instanceof Error?cause.message:'Could not load the driving route.');});
    return()=>{active=false;};
  },[places]);

  useEffect(()=>{
    if(!map.current)return;
    overlays.current.forEach(item=>item.setMap(null));
    const win=window as Window & {google?:{maps?:{Polyline:new(options:Record<string,unknown>)=>GoogleOverlay;Circle:new(options:Record<string,unknown>)=>GoogleOverlay}}};
    const maps=win.google?.maps;if(!maps)return;
    const items:GoogleOverlay[]=[];
    places.forEach((place,index)=>items.push(new maps.Circle({map:map.current,center:{lat:place.coordinate.latitude,lng:place.coordinate.longitude},radius:100,strokeColor:index?'#a78bfa':'#2dd4bf',strokeWeight:2,fillColor:index?'#a78bfa':'#2dd4bf',fillOpacity:.65})));
    const path=route?.length?route:computedRoute;
    if(path.length>1)items.push(new maps.Polyline({map:map.current,path:path.map(point=>({lat:point.latitude,lng:point.longitude})),geodesic:false,strokeColor:'#2dd4bf',strokeOpacity:.9,strokeWeight:4}));
    overlays.current=items;
  },[places,route,computedRoute]);

  if(!center)return <div className="map-placeholder"><MapPin size={23}/><p>Select a pickup and destination to preview the route.</p></div>;
  return <div className="route-map-wrap"><div ref={host} className="route-map" style={{height}} aria-label="Map showing selected route"/>{routeLabel&&<span className="route-label">{routeLabel}</span>}<div className="map-attribution"><a href="https://maps.google.com" target="_blank" rel="noreferrer">Google Maps</a></div>{error&&<div className="map-error" role="status">{error}</div>}</div>;
}

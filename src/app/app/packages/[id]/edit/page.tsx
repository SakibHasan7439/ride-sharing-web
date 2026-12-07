'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useSession } from '@/providers/SessionProvider';
import { PackageEditor } from '@/components/packages/PackageEditor';

export default function EditPackagePage(){const{packages,packagesReady,profile}=useSession();const params=useParams<{id:string}>();const pkg=packages.find(item=>item.id===params.id);if(!pkg&&!packagesReady)return <p className="subtle">Loading package…</p>;if(!pkg)return <section className="surface-card"><h1>Package not found</h1><Link href="/app/packages">Back to packages</Link></section>;if(profile?.uid!==pkg.riderId)return <section className="surface-card"><h1>This package belongs to another driver.</h1><Link href={`/app/packages/${pkg.id}`}>View details</Link></section>;return <PackageEditor initial={pkg}/>;}

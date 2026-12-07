'use client';

import { useSession } from '@/providers/SessionProvider';
import { PackageEditor } from '@/components/packages/PackageEditor';

export default function NewPackagePage(){const{profile}=useSession();if(profile?.role!=='driver')return <section className="surface-card"><h1>Driver account needed</h1><p>Only drivers can create ride packages.</p></section>;return <PackageEditor/>;}

'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { CalendarRange, CarFront, CircleHelp, Home, LogOut, MapPin, Menu, MessageCircle, Package, Settings, UserRound } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { useSession } from '@/providers/SessionProvider';
import { logout } from '@/services/auth';

const links = [
  { href: '/app', label: 'Home', icon: Home },
  { href: '/app/services', label: 'Services', icon: MapPin },
  { href: '/app/packages', label: 'Packages', icon: Package },
  { href: '/app/rides', label: 'Ride requests', icon: CarFront },
  { href: '/app/chat', label: 'Messages', icon: MessageCircle },
  { href: '/app/profile', label: 'Profile', icon: UserRound },
  { href: '/app/settings', label: 'Settings', icon: Settings },
  { href: '/app/help', label: 'Help', icon: CircleHelp },
];

export function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const { user } = useAuth();
  const { profile, messages } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const conversations = new Set(messages.map((message) => message.requestId)).size;

  async function signOut() {
    await logout();
    router.replace('/login');
  }

  return (
    <div className="app-frame">
      {open && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <aside className={`app-sidebar ${open ? 'sidebar-open' : ''}`}>
        <Link className="sidebar-brand" href="/app"><span className="brand-mark">J</span> Jatriya</Link>
        <div className="sidebar-user"><span className="avatar-mini">{(profile?.fullName || user?.displayName || user?.email || 'J').slice(0,1).toUpperCase()}</span><span><strong>{profile?.fullName || user?.displayName || 'Your account'}</strong><small>{profile?.role ? profile.role[0].toUpperCase() + profile.role.slice(1) : 'Member'}</small></span></div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {links.map(({ href, label, icon: Icon }) => {
            const active = href === '/app' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
            return <Link key={href} href={href} className={`nav-link ${active ? 'nav-active' : ''}`} onClick={() => setOpen(false)}><Icon size={18} strokeWidth={1.8}/><span>{label}</span>{label === 'Messages' && conversations > 0 && <span className="nav-count">{conversations}</span>}</Link>;
          })}
        </nav>
        <button className="sidebar-signout" onClick={() => void signOut()}><LogOut size={17}/> Sign out</button>
      </aside>
      <div className="app-content-column">
        <header className="app-topbar">
          <button className="menu-toggle" aria-label="Open navigation" onClick={() => setOpen(true)}><Menu size={21}/></button>
          <div className="topbar-context"><CalendarRange size={16}/><span>Dhaka, Bangladesh</span></div>
          <div className="topbar-right"><span className="topbar-greeting">{profile?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'Welcome'}</span><Link className="avatar-mini" href="/app/profile" aria-label="Open profile">{(profile?.fullName || user?.displayName || user?.email || 'J').slice(0,1).toUpperCase()}</Link></div>
        </header>
        <main className="app-main">{children}</main>
      </div>
    </div>
  );
}

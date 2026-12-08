"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  CarFront,
  CircleHelp,
  House,
  LogOut,
  MapPinned,
  Menu,
  MessagesSquare,
  Package,
  Plus,
  Settings,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Avatar } from "@/components/ui/avatar";
import { CountBadge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useAttention } from "@/hooks/useAttention";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { useSession } from "@/providers/SessionProvider";
import { logout } from "@/services/auth";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  badgeLabel?: string;
};

function isActive(pathname: string, href: string) {
  return href === "/app"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({
  item,
  pathname,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  onNavigate?: () => void;
}) {
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm transition-colors",
        active
          ? "bg-surface-3 font-medium text-fg"
          : "text-fg-muted hover:bg-surface-2 hover:text-fg",
      )}
    >
      <Icon
        className={cn(
          "size-4 shrink-0",
          active ? "text-accent" : "text-fg-subtle group-hover:text-fg-muted",
        )}
        aria-hidden="true"
      />
      <span className="flex-1 truncate">{item.label}</span>
      {item.badge ? (
        <CountBadge count={item.badge} label={item.badgeLabel} />
      ) : null}
    </Link>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const { profile } = useSession();
  const attention = useAttention();
  const driver = profile?.role === "driver";
  const name =
    profile?.fullName || user?.displayName || user?.email || "Your account";

  const main: NavItem[] = [
    { href: "/app", label: "Home", icon: House },
    {
      href: "/app/packages",
      label: "Packages",
      icon: Package,
      badge: attention.packages,
      badgeLabel: driver
        ? `${attention.packages} join requests waiting`
        : "A seat ask needs your confirmation",
    },
    {
      href: "/app/rides",
      label: "Ride requests",
      icon: CarFront,
      badge: attention.rides,
      badgeLabel: driver
        ? `${attention.rides} open ride requests`
        : "A ride needs your confirmation",
    },
    {
      href: "/app/chat",
      label: "Messages",
      icon: MessagesSquare,
      badge: attention.messages,
      badgeLabel: `${attention.messages} conversations with unread messages`,
    },
  ];
  const account: NavItem[] = [
    { href: "/app/services", label: "Saved places", icon: MapPinned },
    { href: "/app/profile", label: "Profile", icon: UserRound },
    { href: "/app/settings", label: "Settings", icon: Settings },
    { href: "/app/help", label: "Help", icon: CircleHelp },
  ];

  async function signOut() {
    try {
      await logout();
      router.replace("/login");
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not sign out",
        description: cause instanceof Error ? cause.message : undefined,
      });
    }
  }

  return (
    <div className="flex h-full flex-col gap-6 px-3 py-4">
      <div className="px-2">
        <Logo href="/app" />
      </div>
      <Link
        href={driver ? "/app/packages/new" : "/app#request-ride"}
        onClick={onNavigate}
        className={buttonVariants({
          variant: "secondary",
          block: true,
          className: "justify-start",
        })}
      >
        <Plus className="text-accent" />{" "}
        {driver ? "New package" : "Request a ride"}
      </Link>
      <nav aria-label="Main" className="grid gap-6">
        <ul className="grid gap-0.5">
          {main.map((item) => (
            <li key={item.href}>
              <NavLink
                item={item}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            </li>
          ))}
        </ul>
        <div>
          <p className="mb-1.5 px-2.5 text-xs font-medium text-fg-subtle">
            Account
          </p>
          <ul className="grid gap-0.5">
            {account.map((item) => (
              <li key={item.href}>
                <NavLink
                  item={item}
                  pathname={pathname}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <div className="mt-auto flex items-center gap-2.5 rounded-xl border border-line bg-surface-2/60 p-2">
        <Link
          href="/app/profile"
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg"
        >
          <Avatar name={name} size="sm" />
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-medium text-fg">
              {name}
            </span>
            <span className="block truncate text-xs text-fg-subtle capitalize">
              {profile?.role ?? "Member"}
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => void signOut()}
          className="grid size-8 shrink-0 place-items-center rounded-lg text-fg-subtle transition-colors hover:bg-surface-3 hover:text-fg"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </div>
  );
}

export function AppShell({ children }: Readonly<{ children: ReactNode }>) {
  const [open, setOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const { profile } = useSession();
  const { user } = useAuth();
  const name = profile?.fullName || user?.displayName || user?.email || "You";

  useEffect(() => {
    const node = drawer.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const close = () => query.matches && setOpen(false);
    query.addEventListener("change", close);
    return () => query.removeEventListener("change", close);
  }, []);

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only z-[60] rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r border-line bg-surface lg:block">
        <SidebarContent />
      </aside>

      <dialog
        ref={drawer}
        aria-label="Navigation"
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
        className="m-0 h-dvh max-h-none w-[min(18rem,85vw)] max-w-none border-r border-line bg-surface p-0 text-fg open:animate-in open:slide-in-from-left open:duration-200 lg:hidden"
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="absolute top-4 right-3 grid size-8 place-items-center rounded-lg text-fg-muted hover:bg-surface-2 hover:text-fg"
          aria-label="Close navigation"
        >
          <X className="size-4" />
        </button>
        {open && <SidebarContent onNavigate={() => setOpen(false)} />}
      </dialog>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-canvas/85 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="grid size-9 place-items-center rounded-lg text-fg-muted hover:bg-surface-2 hover:text-fg"
            aria-label="Open navigation"
            aria-expanded={open}
          >
            <Menu className="size-5" />
          </button>
          <Logo href="/app" />
          <Link
            href="/app/profile"
            className="ml-auto rounded-full"
            aria-label="Your profile"
          >
            <Avatar name={name} size="sm" />
          </Link>
        </header>
        <main
          id="main"
          key={pathname}
          className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 animate-in fade-in duration-200 sm:px-6 lg:px-10 lg:pt-10"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

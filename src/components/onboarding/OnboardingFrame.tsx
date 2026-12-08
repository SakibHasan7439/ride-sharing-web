"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/AuthProvider";
import { logout } from "@/services/auth";

export function OnboardingFrame({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-5 sm:px-8">
        <Logo href="/onboarding/role" />
        <div className="flex items-center gap-3 text-[13px] text-fg-muted">
          <span className="hidden truncate sm:inline">{user?.email}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void logout().then(() => router.replace("/login"))}
          >
            Sign out
          </Button>
        </div>
      </header>
      <main className="flex flex-1 justify-center px-5 pt-6 pb-16 sm:pt-14">
        {children}
      </main>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-sm text-center">
        <LogoMark className="mx-auto size-10" />
        <p className="mt-6 text-sm font-medium text-accent">404</p>
        <h1 className="mt-2 text-2xl font-semibold">This page doesn’t exist</h1>
        <p className="mt-2 text-sm text-fg-muted">
          The link may be broken, or the page may have moved.
        </p>
        <Link
          href="/"
          className={buttonVariants({ variant: "primary", className: "mt-6" })}
        >
          Go to Jatriya
        </Link>
      </div>
    </main>
  );
}

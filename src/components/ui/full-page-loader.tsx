import { LogoMark } from '@/components/brand/Logo';

/** Neutral full-screen state shown while auth/session readiness resolves. */
export function FullPageLoader({ label }: { label: string }) {
  return (
    <main className="grid min-h-dvh place-items-center px-6" aria-busy="true">
      <div className="flex flex-col items-center gap-4" role="status">
        <LogoMark className="size-9 animate-pulse" />
        <p className="text-sm text-fg-muted">{label}</p>
      </div>
    </main>
  );
}

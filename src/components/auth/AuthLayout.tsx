import type { ReactNode } from "react";
import { CalendarCheck2, MessagesSquare, Route } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

const points = [
  {
    icon: Route,
    title: "Matched to your route",
    body: "Packages ranked by how well they fit your pickup, drop-off and timing.",
  },
  {
    icon: CalendarCheck2,
    title: "A seat every weekday",
    body: "Weekly prices for the trip you already make, set by the driver up front.",
  },
  {
    icon: MessagesSquare,
    title: "Chat once confirmed",
    body: "Conversations open only after the ride is confirmed by both sides.",
  },
];

export function AuthLayout({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden overflow-hidden border-r border-line bg-surface lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-40 size-[520px] rounded-full bg-accent/[0.06] blur-3xl"
        />
        <Logo />
        <div className="relative max-w-md">
          <p className="text-2xl leading-snug font-semibold tracking-tight">
            Your journey, together. A simpler way to get where you’re going
            every day.
          </p>
          <ul className="mt-10 grid gap-6">
            {points.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line-strong bg-surface-2 text-accent">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium">{title}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-fg-muted">
                    {body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-fg-subtle">
          Serving commuters across Dhaka, Bangladesh.
        </p>
      </aside>

      <main className="flex flex-col px-5 py-6 sm:px-10">
        <Logo className="lg:hidden" />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-fg-muted">{description}</p>
          <div className="mt-8">{children}</div>
          {footer && (
            <p className="mt-8 text-center text-sm text-fg-muted">{footer}</p>
          )}
        </div>
      </main>
    </div>
  );
}

import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  Check,
  MessagesSquare,
  Route,
  ShieldCheck,
  Star,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { SignedInRedirect } from "@/components/marketing/SignedInRedirect";
import { buttonVariants } from "@/components/ui/button";
import { siteUrl } from "@/lib/site";

export const metadata = {
  alternates: siteUrl ? { canonical: "/" } : undefined,
};

const passengerSteps = [
  {
    title: "Describe your commute",
    body: "Set where you start, where you’re going, when you leave and which days.",
  },
  {
    title: "Compare matching packages",
    body: "Drivers on your route are ranked by route overlap, shared days and departure time.",
  },
  {
    title: "Ask, confirm, ride",
    body: "Ask for a seat. Once the driver accepts and you confirm, chat opens to plan pickup.",
  },
];

const driverSteps = [
  {
    title: "Publish a package",
    body: "Share the route you already drive, your times, days, weekly price and spare seats.",
  },
  {
    title: "Review join requests",
    body: "Accept the passengers who fit. Seats are reserved automatically as you accept.",
  },
  {
    title: "Pause or end anytime",
    body: "Pausing or ending a package closes open asks and releases reserved seats.",
  },
];

const features = [
  {
    icon: CalendarCheck2,
    title: "Weekly ride packages",
    body: "Fixed weekly prices for the trips you take every day. Weekly, 15-day or monthly.",
  },
  {
    icon: Route,
    title: "Route-aware matching",
    body: "Matches consider pickup and drop-off distance, corridors along the driver’s route, weekdays and time.",
  },
  {
    icon: ShieldCheck,
    title: "Confirm before you chat",
    body: "Conversations only open after both sides agree, so contact stays between confirmed riders.",
  },
  {
    icon: MessagesSquare,
    title: "Real-time coordination",
    body: "Requests, seat changes and messages update live for both passenger and driver.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh overflow-x-clip">
      <SignedInRedirect />
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav aria-label="Account" className="flex items-center gap-1.5">
          <Link
            href="/login"
            className={buttonVariants({ variant: "ghost", size: "md" })}
          >
            Log in
          </Link>
          <Link
            href="/register"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Get started
          </Link>
        </nav>
      </header>

      <main>
        <section className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pt-14 pb-20 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pt-24 lg:pb-28">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[480px] w-[880px] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-3xl"
          />
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface px-3 py-1 text-xs text-fg-muted">
              <span
                className="size-1.5 rounded-full bg-accent"
                aria-hidden="true"
              />{" "}
              Built for daily commutes in Dhaka
            </p>
            <h1 className="mt-6 text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl lg:text-[56px]">
              Share the ride you
              <br className="hidden sm:block" /> already take every day.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-fg-muted sm:text-lg">
              Jatriya pairs passengers with drivers who make the same trip.
              Request a one-off ride, or join a weekly package with a fixed
              price and a seat you can count on.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className={buttonVariants({ variant: "primary", size: "lg" })}
              >
                Create a free account <ArrowRight />
              </Link>
              <Link
                href="/login"
                className={buttonVariants({ variant: "secondary", size: "lg" })}
              >
                I already have an account
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-fg-muted">
              {[
                "Passengers and drivers",
                "Weekly, 15-day or monthly",
                "Chat after confirmation",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="size-3.5 text-accent" aria-hidden="true" />{" "}
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <figure
            className="relative mx-auto w-full max-w-md"
            aria-label="Example of a ride package in Jatriya"
          >
            <div className="rounded-2xl border border-line-strong bg-surface p-5 shadow-dialog">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-fg-subtle">
                  Example package
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2 py-0.5 text-xs text-success">
                  <span className="size-1.5 rounded-full bg-current" />
                  Live
                </span>
              </div>
              <ol className="relative mt-5 grid gap-5 pl-6 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-line-strong">
                <li className="relative">
                  <span className="absolute top-1.5 -left-6 size-[11px] rounded-full border-2 border-accent bg-surface" />
                  <p className="text-xs text-fg-subtle">From</p>
                  <p className="text-sm font-medium">Mirpur 10</p>
                </li>
                <li className="relative">
                  <span className="absolute top-1.5 -left-6 size-[11px] rounded-full bg-[#a78bfa]" />
                  <p className="text-xs text-fg-subtle">To</p>
                  <p className="text-sm font-medium">Gulshan 1</p>
                </li>
              </ol>
              <dl className="mt-5 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line text-center">
                {[
                  ["Leaves", "8:30 AM"],
                  ["Days", "Sun–Thu"],
                  ["Seats", "2 left"],
                ].map(([term, value]) => (
                  <div key={term} className="bg-surface-2 px-2 py-3">
                    <dt className="text-[11px] text-fg-subtle">{term}</dt>
                    <dd className="mt-0.5 text-sm font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-5 mb-3 flex items-end justify-between">
                <p>
                  <span className="text-2xl font-semibold tabular">৳1,400</span>
                  <span className="text-sm text-fg-muted"> / week</span>
                </p>
                <span
                  className={buttonVariants({ variant: "primary", size: "sm" })}
                >
                  Ask to join
                </span>
              </div>
            </div>
            <div className="relative z-10 mx-auto -mt-3 hidden w-fit items-center gap-3 rounded-xl border border-line-strong bg-surface-2 px-4 py-3 shadow-popover sm:flex lg:mr-auto lg:-ml-6">
              <span className="grid size-8 place-items-center rounded-full bg-accent/15 text-accent">
                <Star className="size-4" />
              </span>
              <div>
                <p className="text-[13px] font-medium">Great match</p>
                <p className="text-xs text-fg-muted">
                  5 shared days · 10 min apart
                </p>
              </div>
            </div>
          </figure>
        </section>

        <section
          aria-labelledby="how-heading"
          className="border-y border-line bg-surface/50"
        >
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <h2 id="how-heading" className="text-2xl font-semibold sm:text-3xl">
              How Jatriya works
            </h2>
            <p className="mt-2 max-w-xl text-fg-muted">
              One account type for each side of the trip. Pick passenger or
              driver when you sign up.
            </p>
            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              {[
                { label: "For passengers", steps: passengerSteps },
                { label: "For drivers", steps: driverSteps },
              ].map((group) => (
                <div
                  key={group.label}
                  className="rounded-2xl border border-line bg-surface p-6 sm:p-8"
                >
                  <h3 className="text-sm font-medium text-accent">
                    {group.label}
                  </h3>
                  <ol className="mt-6 grid gap-6">
                    {group.steps.map((step, index) => (
                      <li key={step.title} className="flex gap-4">
                        <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line-strong text-xs font-medium text-fg-muted tabular">
                          {index + 1}
                        </span>
                        <div>
                          <p className="font-medium">{step.title}</p>
                          <p className="mt-1 text-sm leading-relaxed text-fg-muted">
                            {step.body}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          aria-labelledby="features-heading"
          className="mx-auto max-w-6xl px-5 py-20 sm:px-8"
        >
          <h2
            id="features-heading"
            className="text-2xl font-semibold sm:text-3xl"
          >
            Designed around the commute
          </h2>
          <div className="mt-10 grid gap-x-10 gap-y-10 sm:grid-cols-2">
            {features.map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-surface text-accent">
                  <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-medium">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">
                    {body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-line bg-surface p-8 sm:flex-row sm:items-center sm:p-10">
            <div>
              <h2 className="text-xl font-semibold sm:text-2xl">
                Ready for an easier commute?
              </h2>
              <p className="mt-1.5 text-fg-muted">
                Set up takes about two minutes.
              </p>
            </div>
            <Link
              href="/register"
              className={buttonVariants({ variant: "primary", size: "lg" })}
            >
              Get started <ArrowRight />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-[13px] text-fg-subtle sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} Jatriya. Your journey, together.</p>
          <nav aria-label="Footer" className="flex gap-5">
            <Link className="hover:text-fg" href="/login">
              Log in
            </Link>
            <Link className="hover:text-fg" href="/register">
              Create account
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

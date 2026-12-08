import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import {
  RequestStatusBadge,
  PackageStatusBadge,
} from "@/components/rides/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Help" };

const sections = [
  {
    id: "getting-started",
    title: "Getting started",
    items: [
      {
        q: "What’s the difference between a ride request and a package?",
        a: "A ride request is a one-off trip you post with a fare offer; any driver can accept it. A package is a recurring route a driver publishes with fixed times, days and a weekly price. Passengers ask to join a package to reserve a seat.",
      },
      {
        q: "Can I be both a passenger and a driver?",
        a: "Each account has one role, chosen when you sign up. To use the other role, create a separate account with a different email.",
      },
    ],
  },
  {
    id: "passengers",
    title: "For passengers",
    items: [
      {
        q: "How do I find a package for my commute?",
        a: "Open Packages and save your commute: where you start, where you go, when you leave and which days. Matching packages are ranked by how close the route runs to your places, shared weekdays, departure time difference, price and the driver’s rating.",
      },
      {
        q: "What happens after I ask to join?",
        a: "The driver accepts or declines. If they accept, a seat is reserved for you and you confirm to lock it in. Confirming opens the chat so you can agree on pickup details.",
      },
      {
        q: "Why can’t I ask to join another package?",
        a: "You can have one active package ask at a time, whether it’s waiting, accepted or confirmed. Cancel your current ask first to ask a different driver.",
      },
    ],
  },
  {
    id: "drivers",
    title: "For drivers",
    items: [
      {
        q: "How do seats work?",
        a: "Accepting a join request reserves one seat immediately. If the passenger doesn’t confirm, you can withdraw your acceptance to free the seat. When a package is full, it stops accepting requests.",
      },
      {
        q: "What happens when I pause or end a package?",
        a: "Open and accepted asks are cancelled and reserved seats released. Confirmed passengers keep their seats. A paused package can be made live again; an ended package can’t be restarted. Packages also end automatically on their end date.",
      },
      {
        q: "What does declining a ride request do?",
        a: "Declining closes that one-off request for every driver, and the passenger needs to post a new one. If you simply can’t take it, you can leave it for another driver.",
      },
    ],
  },
  {
    id: "account",
    title: "Account and privacy",
    items: [
      {
        q: "Who can see my phone number?",
        a: "Your profile details, including your phone, are available to other signed-in members, and you share them directly with the people you confirm a trip with. Keep your bio free of anything you don’t want others to see.",
      },
      {
        q: "I forgot my password",
        a: "Use “Forgot password?” on the log-in page and we’ll email you a reset link. If you’re signed in, you can change it in Settings.",
      },
      {
        q: "Why are my saved places missing on another device?",
        a: "Saved places are stored in the browser you saved them on and don’t sync between devices.",
      },
    ],
  },
];

export default function HelpPage() {
  return (
    <>
      <PageHeader
        title="Help"
        description="How rides, packages and chats work on Jatriya."
      />
      <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Help topics" className="hidden lg:block">
          <ul className="sticky top-10 grid gap-1 text-sm">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="block rounded-md px-2.5 py-1.5 text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
                >
                  {section.title}
                </a>
              </li>
            ))}
            <li>
              <a
                href="#statuses"
                className="block rounded-md px-2.5 py-1.5 text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
              >
                Statuses explained
              </a>
            </li>
          </ul>
        </nav>
        <div className="grid gap-8">
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-heading`}
              className="scroll-mt-20"
            >
              <h2
                id={`${section.id}-heading`}
                className="mb-3 text-[15px] font-semibold"
              >
                {section.title}
              </h2>
              <Card className="divide-y divide-line">
                {section.items.map((item) => (
                  <details key={item.q} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-medium transition-colors hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
                      {item.q}
                      <ChevronDown
                        className="size-4 shrink-0 text-fg-subtle transition-transform group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="px-5 pb-4 text-[13px] leading-relaxed text-fg-muted">
                      {item.a}
                    </p>
                  </details>
                ))}
              </Card>
            </section>
          ))}

          <section
            id="statuses"
            aria-labelledby="statuses-heading"
            className="scroll-mt-20"
          >
            <h2
              id="statuses-heading"
              className="mb-3 text-[15px] font-semibold"
            >
              Statuses explained
            </h2>
            <Card>
              <dl className="divide-y divide-line text-[13px]">
                {(
                  [
                    ["open", "Posted and waiting for a driver to respond."],
                    [
                      "accepted_by_driver",
                      "A driver accepted. The passenger confirms to finish.",
                    ],
                    ["confirmed", "Both sides agreed. Chat is open."],
                    ["rejected", "The driver declined."],
                    ["cancelled", "Cancelled by the passenger or driver."],
                  ] as const
                ).map(([status, text]) => (
                  <div
                    key={status}
                    className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center"
                  >
                    <dt className="sm:w-56">
                      <RequestStatusBadge status={status} role="passenger" />
                    </dt>
                    <dd className="text-fg-muted">{text}</dd>
                  </div>
                ))}
                {(
                  [
                    ["live", "Accepting join requests."],
                    ["paused", "Temporarily hidden from new requests."],
                    ["ended", "Finished, either manually or on its end date."],
                  ] as const
                ).map(([status, text]) => (
                  <div
                    key={status}
                    className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center"
                  >
                    <dt className="sm:w-56">
                      <PackageStatusBadge status={status} />
                    </dt>
                    <dd className="text-fg-muted">{text}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          </section>

          <div className="flex flex-wrap gap-2">
            <Link href="/app/rides" className={buttonVariants({ size: "sm" })}>
              Your ride requests
            </Link>
            <Link
              href="/app/packages"
              className={buttonVariants({ size: "sm" })}
            >
              Packages
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

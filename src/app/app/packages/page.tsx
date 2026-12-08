"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Inbox,
  MessagesSquare,
  Package,
  Pencil,
  Plus,
  Route,
  Search,
  Users,
} from "lucide-react";
import { SeatAskItem } from "@/components/packages/SeatAskItem";
import { WeekdayPicker } from "@/components/packages/WeekdayPicker";
import { PlaceSearch } from "@/components/places/PlaceSearch";
import { RouteText } from "@/components/rides/RouteText";
import {
  PackageStatusBadge,
  RequestStatusBadge,
} from "@/components/rides/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { ListSkeleton } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";
import { WEEKDAY_COMMUTE } from "@/constants/ride";
import { useAction } from "@/hooks/useAction";
import { useSeatAskActions } from "@/hooks/useSeatAskActions";
import {
  formatClockDisplay,
  formatPricePerWeek,
  formatScheduleLine,
  formatWeekdays,
  packageLengthShortLabel,
  seatsLeftLabel,
} from "@/lib/packages/labels";
import { useSession } from "@/providers/SessionProvider";
import type { Place } from "@/types/geo";
import type { PackageMatch, RidePackage, Weekday } from "@/types/ride";

function SeatMeter({ pkg }: { pkg: RidePackage }) {
  const filled = pkg.seats - pkg.seatsLeft;
  return (
    <span className="flex items-center gap-2 text-xs text-fg-muted">
      <span className="flex gap-0.5" aria-hidden="true">
        {Array.from({ length: pkg.seats }, (_, index) => (
          <span
            key={index}
            className={
              index < filled
                ? "h-1.5 w-3 rounded-full bg-accent"
                : "h-1.5 w-3 rounded-full bg-line-strong"
            }
          />
        ))}
      </span>
      <span className="tabular">
        {filled}/{pkg.seats} filled
      </span>
    </span>
  );
}

function DriverPackages({ now }: { now: number }) {
  const { myPackages, packagesReady, pendingSeatRequests } = useSession();
  const actions = useSeatAskActions();
  const [filter, setFilter] = useState<"current" | "ended">("current");
  const isEnded = (pkg: RidePackage) =>
    pkg.status === "ended" || (pkg.status === "live" && pkg.endsAt < now);
  const current = myPackages.filter((pkg) => !isEnded(pkg));
  const ended = myPackages.filter(isEnded);
  const rows = filter === "current" ? current : ended;

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader
          icon={<Inbox />}
          title="Join requests"
          description="Passengers asking for a seat in your packages."
          action={
            pendingSeatRequests.length > 0 && (
              <Badge tone="warning">{pendingSeatRequests.length} pending</Badge>
            )
          }
        />
        {pendingSeatRequests.length === 0 ? (
          <EmptyState
            compact
            icon={<Users />}
            title="No pending requests"
            description="When a passenger asks to join, you can accept or decline here."
          />
        ) : (
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {pendingSeatRequests.map((ask) => (
              <SeatAskItem
                key={ask.id}
                ask={ask}
                busy={actions.busy}
                now={now}
                onAccept={(item) => void actions.accept(item)}
                onDecline={(item) => void actions.decline(item)}
                onWithdraw={(item) => void actions.withdraw(item)}
              />
            ))}
          </ul>
        )}
      </Card>

      <section aria-labelledby="my-packages-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="my-packages-heading" className="text-[15px] font-semibold">
            Your packages
          </h2>
          <Tabs
            idPrefix="pkgs"
            label="Filter packages"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "current", label: "Current", count: current.length },
              { value: "ended", label: "Ended", count: ended.length },
            ]}
          />
        </div>
        <Card
          id="pkgs-panel"
          role="tabpanel"
          aria-labelledby={`pkgs-tab-${filter}`}
        >
          {!packagesReady ? (
            <ListSkeleton rows={3} label="Loading packages" />
          ) : rows.length === 0 ? (
            filter === "current" ? (
              <EmptyState
                icon={<Package />}
                title="No active packages"
                description="Publish a route you drive regularly. Passengers on similar routes will see it in their matches."
                action={
                  <Link
                    href="/app/packages/new"
                    className={buttonVariants({
                      variant: "primary",
                      size: "sm",
                    })}
                  >
                    <Plus /> Create package
                  </Link>
                }
              />
            ) : (
              <EmptyState
                icon={<Package />}
                title="No ended packages"
                description="Packages move here once they end or reach their end date."
              />
            )
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((pkg) => (
                <li key={pkg.id}>
                  <Link
                    href={`/app/packages/${pkg.id}`}
                    className="grid gap-3 px-5 py-4 transition-colors hover:bg-surface-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <RouteText from={pkg.from.name} to={pkg.to.name} />
                      <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-fg-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="size-3" aria-hidden="true" />
                          {formatScheduleLine(pkg)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="size-3" aria-hidden="true" />
                          {formatWeekdays(pkg.weekdays)}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:justify-end">
                      <SeatMeter pkg={pkg} />
                      <span className="text-sm font-medium tabular">
                        {formatPricePerWeek(pkg.pricePerWeek, pkg.currency)}
                      </span>
                      <PackageStatusBadge
                        status={pkg.status}
                        expired={pkg.status === "live" && pkg.endsAt < now}
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}

function MatchRow({
  match,
  disabledReason,
  busy,
  onJoin,
}: {
  match: PackageMatch;
  disabledReason?: string;
  busy: boolean;
  onJoin: () => void;
}) {
  const { pkg } = match;
  const tone =
    match.tier === "great"
      ? "success"
      : match.tier === "good"
        ? "accent"
        : "neutral";
  return (
    <li className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/app/packages/${pkg.id}`}
            className="min-w-0 hover:underline"
          >
            <RouteText from={pkg.from.name} to={pkg.to.name} />
          </Link>
          <Badge tone={tone} className="capitalize" title={match.reason}>
            {match.tier} match
          </Badge>
        </div>
        <p className="text-xs text-fg-muted">
          {pkg.riderName} · {formatScheduleLine(pkg)} ·{" "}
          {packageLengthShortLabel(pkg.packageLength)}
        </p>
        {match.factors.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Why it matches">
            {match.factors.map((factor) => (
              <li
                key={factor}
                className="rounded-md bg-surface-2 px-2 py-0.5 text-[11px] text-fg-muted"
              >
                {factor}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex items-center gap-3 sm:flex-col sm:items-end">
        <p className="text-sm font-semibold tabular">
          {formatPricePerWeek(pkg.pricePerWeek, pkg.currency)}
        </p>
        <p className="text-xs text-fg-subtle">
          {seatsLeftLabel(pkg.seatsLeft, pkg.seats)}
        </p>
        <div className="ml-auto flex gap-2 sm:ml-0">
          <Link
            href={`/app/packages/${pkg.id}`}
            className={buttonVariants({ size: "sm", variant: "ghost" })}
          >
            Details
          </Link>
          <Button
            size="sm"
            variant="primary"
            loading={busy}
            disabled={Boolean(disabledReason) || pkg.seatsLeft <= 0}
            title={disabledReason}
            onClick={onJoin}
          >
            Ask to join
          </Button>
        </div>
      </div>
    </li>
  );
}

function CommuteForm({ onDone }: { onDone: () => void }) {
  const { findARide, saveFindARide } = useSession();
  const { busy, run } = useAction();
  const [from, setFrom] = useState<Place | null>(findARide?.from ?? null);
  const [to, setTo] = useState<Place | null>(findARide?.to ?? null);
  const [time, setTime] = useState(findARide?.leaveAround ?? "08:00");
  const [weekdays, setWeekdays] = useState<Weekday[]>(
    findARide?.weekdays ?? WEEKDAY_COMMUTE,
  );
  const [errors, setErrors] = useState<{
    from?: string;
    to?: string;
    days?: string;
  }>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!from) next.from = "Choose where your commute starts.";
    if (!to) next.to = "Choose where you’re headed.";
    if (from && to && from.id === to.id)
      next.to = "Choose two different places.";
    if (!weekdays.length) next.days = "Select at least one day.";
    setErrors(next);
    if (Object.keys(next).length || !from || !to) return;
    if (
      await run(
        "save",
        () => saveFindARide({ from, to, leaveAround: time, weekdays }),
        {
          success: "Commute saved",
          successDetail:
            "Matches update automatically as drivers publish packages.",
        },
      )
    )
      onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 p-5">
      <div className="grid gap-4 md:grid-cols-2">
        <PlaceSearch
          label="From"
          value={from}
          onChange={setFrom}
          placeholder="Home, office, area…"
          error={errors.from}
        />
        <PlaceSearch
          label="To"
          value={to}
          onChange={setTo}
          placeholder="Where do you go daily?"
          error={errors.to}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-[160px_minmax(0,1fr)]">
        <Field label="Leave around" htmlFor="leaveAround">
          <Input
            id="leaveAround"
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
        </Field>
        <div className="grid content-start gap-1.5">
          <p id="commute-days" className="text-[13px] font-medium">
            Days
          </p>
          <WeekdayPicker
            value={weekdays}
            onChange={setWeekdays}
            labelledBy="commute-days"
            invalid={Boolean(errors.days)}
          />
          {errors.days && (
            <p className="text-xs text-danger" role="alert">
              {errors.days}
            </p>
          )}
        </div>
      </div>
      <div className="flex justify-end gap-2">
        {findARide && (
          <Button variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" loading={busy === "save"}>
          <Search /> Find matches
        </Button>
      </div>
    </form>
  );
}

function PassengerPackages() {
  const {
    findARide,
    matchedPackages,
    packagesReady,
    myActiveSeatRequest,
    clearNeed,
  } = useSession();
  const actions = useSeatAskActions();
  const confirm = useConfirm();
  const { run } = useAction();
  const [editing, setEditing] = useState(false);
  const showForm = editing || !findARide;
  const ask = myActiveSeatRequest;

  async function clear() {
    if (
      await confirm({
        title: "Clear your saved commute?",
        description: "You’ll stop seeing matches until you set a new one.",
        confirmLabel: "Clear commute",
        tone: "danger",
      })
    ) {
      await run("clear", clearNeed, { success: "Commute cleared" });
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="grid content-start gap-6">
        <Card>
          <CardHeader
            icon={<Route />}
            title="Your commute"
            description={
              showForm
                ? "Tell us your regular trip. We’ll rank packages by route, days and time."
                : undefined
            }
            action={
              !showForm && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditing(true)}
                >
                  <Pencil /> Edit
                </Button>
              )
            }
          />
          {showForm ? (
            <CommuteForm onDone={() => setEditing(false)} />
          ) : (
            <CardBody className="flex flex-col gap-3 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <RouteText from={findARide.from.name} to={findARide.to.name} />
                <p className="text-xs text-fg-muted">
                  Leaves around {formatClockDisplay(findARide.leaveAround)} ·{" "}
                  {formatWeekdays(findARide.weekdays)}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="self-start text-fg-subtle hover:text-danger sm:self-auto"
                onClick={() => void clear()}
              >
                Clear
              </Button>
            </CardBody>
          )}
        </Card>

        {findARide && (
          <Card>
            <CardHeader
              title="Matching packages"
              description="Ranked by route overlap, shared days, departure time, price and rating."
              action={packagesReady && <Badge>{matchedPackages.length}</Badge>}
            />
            {!packagesReady ? (
              <ListSkeleton rows={3} label="Finding matches" />
            ) : matchedPackages.length === 0 ? (
              <EmptyState
                icon={<Package />}
                title="No packages match yet"
                description="Try a different departure time or more days. New packages appear here automatically."
                action={
                  <Button size="sm" onClick={() => setEditing(true)}>
                    Adjust commute
                  </Button>
                }
              />
            ) : (
              <ul className="mt-3 divide-y divide-line border-t border-line">
                {matchedPackages.map((match) => (
                  <MatchRow
                    key={match.pkg.id}
                    match={match}
                    busy={actions.busy === `join:${match.pkg.id}`}
                    disabledReason={
                      ask
                        ? "You already have an active ask. Cancel it to ask another driver."
                        : undefined
                    }
                    onJoin={() =>
                      void actions.join(match.pkg.id, match.pkg.riderName)
                    }
                  />
                ))}
              </ul>
            )}
          </Card>
        )}
      </div>

      <aside className="grid content-start gap-6">
        <Card>
          <CardHeader
            title="Your package ask"
            description="You can have one active ask at a time."
          />
          {!ask ? (
            <EmptyState
              compact
              icon={<Users />}
              title="No ask in progress"
              description="Ask to join a matching package to reserve a seat."
            />
          ) : (
            <CardBody className="grid gap-4 pt-4">
              <div className="space-y-1.5">
                <RequestStatusBadge status={ask.status} role="passenger" />
                <RouteText from={ask.fromLabel} to={ask.toLabel} />
                <p className="text-xs text-fg-muted">
                  with {ask.riderName} ·{" "}
                  <span className="tabular">
                    {formatPricePerWeek(ask.pricePerWeek, ask.currency)}
                  </span>
                </p>
              </div>
              <p className="text-[13px] leading-relaxed text-fg-muted">
                {ask.status === "open"
                  ? "Waiting for the driver to accept."
                  : ask.status === "accepted_by_driver"
                    ? "The driver reserved a seat for you. Confirm to lock it in and open the chat."
                    : "Your seat is confirmed. Coordinate pickup in chat."}
              </p>
              <div className="flex flex-wrap gap-2">
                {ask.status === "accepted_by_driver" && (
                  <Button
                    variant="primary"
                    size="sm"
                    loading={actions.busy === `confirm:${ask.id}`}
                    disabled={Boolean(actions.busy)}
                    onClick={() => void actions.confirmSeat(ask)}
                  >
                    Confirm seat
                  </Button>
                )}
                {ask.status === "confirmed" && (
                  <Link
                    href={`/app/chat/${ask.id}`}
                    className={buttonVariants({
                      size: "sm",
                      variant: "primary",
                    })}
                  >
                    <MessagesSquare /> Open chat
                  </Link>
                )}
                <Link
                  href={`/app/packages/${ask.packageId}`}
                  className={buttonVariants({ size: "sm" })}
                >
                  View package <ArrowRight />
                </Link>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-fg-subtle hover:text-danger"
                  disabled={Boolean(actions.busy)}
                  loading={actions.busy === `cancel:${ask.id}`}
                  onClick={() => void actions.cancelAsk(ask)}
                >
                  Cancel ask
                </Button>
              </div>
            </CardBody>
          )}
        </Card>
      </aside>
    </div>
  );
}

export default function PackagesPage() {
  const { profile } = useSession();
  const [now] = useState(() => Date.now());
  const driver = profile?.role === "driver";
  return (
    <>
      <PageHeader
        title={driver ? "Packages" : "Find a package"}
        description={
          driver
            ? "Recurring routes you offer, and the passengers asking to join them."
            : "Weekly rides on your route with a fixed price and a reserved seat."
        }
        actions={
          driver && (
            <Link
              className={buttonVariants({ variant: "primary" })}
              href="/app/packages/new"
            >
              <Plus /> New package
            </Link>
          )
        }
      />
      {driver ? <DriverPackages now={now} /> : <PassengerPackages />}
    </>
  );
}

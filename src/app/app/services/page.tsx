"use client";

import { useState, type FormEvent } from "react";
import {
  Briefcase,
  House,
  Info,
  MapPin,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { PlaceSearch } from "@/components/places/PlaceSearch";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useAction } from "@/hooks/useAction";
import { useSavedPlaces } from "@/hooks/useSavedPlaces";
import type { Place } from "@/types/geo";
import type { SavedPlace } from "@/types/savedPlace";

const MAX_SHORTCUTS = 12;

function SlotCard({
  kind,
  row,
  onSave,
  onRemove,
  busy,
}: {
  kind: "home" | "work";
  row: SavedPlace | null;
  onSave: (place: Place) => Promise<boolean>;
  onRemove: (row: SavedPlace) => void;
  busy: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const Icon = kind === "home" ? House : Briefcase;
  const title = kind === "home" ? "Home" : "Work";

  async function save() {
    if (place && (await onSave(place))) {
      setEditing(false);
      setPlace(null);
    }
  }

  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-accent">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">{title}</h2>
          {row && !editing ? (
            <p
              className="mt-0.5 truncate text-[13px] text-fg-muted"
              title={row.place.subtitle}
            >
              {row.place.name} · {row.place.subtitle}
            </p>
          ) : (
            !editing && (
              <p className="mt-0.5 text-[13px] text-fg-subtle">Not set</p>
            )
          )}
        </div>
        {!editing && (
          <div className="flex gap-1">
            <Button
              size="sm"
              variant={row ? "ghost" : "secondary"}
              onClick={() => setEditing(true)}
            >
              {row ? (
                <>
                  <Pencil /> Change
                </>
              ) : (
                <>
                  <Plus /> Set {title.toLowerCase()}
                </>
              )}
            </Button>
            {row && (
              <Button
                size="icon-sm"
                variant="ghost"
                className="text-fg-subtle hover:text-danger"
                aria-label={`Remove ${title}`}
                onClick={() => onRemove(row)}
              >
                <Trash2 />
              </Button>
            )}
          </div>
        )}
      </div>
      {editing && (
        <div className="mt-4 grid gap-3">
          <PlaceSearch
            label={`${title} address`}
            value={place}
            onChange={setPlace}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditing(false);
                setPlace(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!place}
              loading={busy}
              onClick={() => void save()}
            >
              Save {title.toLowerCase()}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function SavedPlacesPage() {
  const saved = useSavedPlaces();
  const confirm = useConfirm();
  const { busy, run } = useAction();
  const [place, setPlace] = useState<Place | null>(null);
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  const full = saved.shortcuts.length >= MAX_SHORTCUTS;

  async function addShortcut(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!place) return setError("Choose a place to save.");
    setError("");
    if (
      await run(
        "shortcut",
        () => saved.save({ kind: "shortcut", place, label }),
        { success: "Place saved" },
      )
    ) {
      setPlace(null);
      setLabel("");
    }
  }

  async function remove(row: SavedPlace) {
    if (
      await confirm({
        title: `Remove “${row.label}”?`,
        description:
          "It will no longer appear as a suggestion in place search on this browser.",
        confirmLabel: "Remove",
        tone: "danger",
      })
    ) {
      await run(`remove:${row.id}`, () => saved.remove(row.id), {
        success: "Place removed",
      });
    }
  }

  return (
    <>
      <PageHeader
        title="Saved places"
        description="Pick these in one tap whenever you search for a place."
      />
      <p className="mb-6 flex items-start gap-2 rounded-lg border border-line bg-surface px-3.5 py-2.5 text-[13px] text-fg-muted">
        <Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />{" "}
        Saved places are stored in this browser only, the same way the mobile
        app keeps them on the device. They don’t sync between devices.
      </p>

      {!saved.ready ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      ) : (
        <div className="grid gap-6">
          <div className="grid gap-4 md:grid-cols-2">
            <SlotCard
              kind="home"
              row={saved.home}
              busy={busy === "home"}
              onSave={(next) =>
                run("home", () => saved.save({ kind: "home", place: next }), {
                  success: "Home saved",
                })
              }
              onRemove={(row) => void remove(row)}
            />
            <SlotCard
              kind="work"
              row={saved.work}
              busy={busy === "work"}
              onSave={(next) =>
                run("work", () => saved.save({ kind: "work", place: next }), {
                  success: "Work saved",
                })
              }
              onRemove={(row) => void remove(row)}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <Card className="self-start">
              <CardHeader
                icon={<Star />}
                title="Frequent destinations"
                description={`${saved.shortcuts.length} of ${MAX_SHORTCUTS} saved`}
              />
              {saved.shortcuts.length === 0 ? (
                <EmptyState
                  compact
                  icon={<MapPin />}
                  title="No destinations yet"
                  description="Save places you visit often, like a school, gym or a relative’s home."
                />
              ) : (
                <ul className="mt-3 divide-y divide-line border-t border-line">
                  {saved.shortcuts.map((row) => (
                    <li
                      key={row.id}
                      className="flex items-center gap-3 px-5 py-3"
                    >
                      <MapPin
                        className="size-4 shrink-0 text-fg-subtle"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {row.label}
                        </span>
                        <span className="block truncate text-xs text-fg-muted">
                          {row.place.subtitle}
                        </span>
                      </span>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="text-fg-subtle hover:text-danger"
                        aria-label={`Remove ${row.label}`}
                        loading={busy === `remove:${row.id}`}
                        onClick={() => void remove(row)}
                      >
                        {busy !== `remove:${row.id}` && <Trash2 />}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="self-start">
              <CardHeader title="Add a destination" />
              <form
                onSubmit={addShortcut}
                noValidate
                className="grid gap-4 p-5"
              >
                <PlaceSearch
                  label="Place"
                  value={place}
                  onChange={(next) => {
                    setPlace(next);
                    setError("");
                  }}
                  error={error}
                />
                <Field
                  label="Label"
                  htmlFor="place-label"
                  optional
                  hint="Defaults to the place name."
                >
                  <Input
                    id="place-label"
                    aria-describedby="place-label-hint"
                    maxLength={40}
                    value={label}
                    onChange={(event) => setLabel(event.target.value)}
                    placeholder={place?.name || "e.g. School"}
                  />
                </Field>
                <Button
                  type="submit"
                  variant="primary"
                  loading={busy === "shortcut"}
                  disabled={full}
                >
                  {full ? (
                    "Limit reached"
                  ) : (
                    <>
                      <Plus /> Save place
                    </>
                  )}
                </Button>
                {full && (
                  <p className="text-xs text-fg-subtle">
                    Remove a destination to add another.
                  </p>
                )}
              </form>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Car, Motorbike, Phone, Star, UserRound, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getUserProfile } from "@/lib/firebase/users";
import type { UserProfile } from "@/types/ride";

export function ProfileDetailsDialog({
  uid,
  label,
  onClose,
}: {
  uid: string;
  label: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    let current = true;
    getUserProfile(uid)
      .then((result) => {
        if (current) setProfile(result);
      })
      .catch(() => {
        if (current) setError(true);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
      if (dialog.open) dialog.close();
    };
  }, [uid]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto max-h-[min(85dvh,42rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-line-strong bg-surface p-0 text-fg shadow-dialog backdrop:bg-black/60 open:animate-in open:fade-in open:zoom-in-95 open:duration-150"
    >
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
        <div>
          <h2 id={titleId} className="font-semibold">
            {label}
          </h2>
          <p className="mt-1 text-sm text-fg-muted">Profile information</p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Close profile details"
          onClick={onClose}
        >
          <X />
        </Button>
      </div>

      <div className="p-5 sm:p-6">
        {loading ? (
          <p role="status" className="py-8 text-center text-sm text-fg-muted">
            Loading profile…
          </p>
        ) : error ? (
          <p role="alert" className="py-8 text-center text-sm text-fg-muted">
            We couldn’t load this profile. Please try again.
          </p>
        ) : !profile ? (
          <div className="flex flex-col items-center py-8 text-center">
            <UserRound className="size-6 text-fg-subtle" />
            <p className="mt-3 font-medium">Profile unavailable</p>
            <p className="mt-1 text-sm text-fg-muted">
              This account may have been removed or is not available yet.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-4">
              <Avatar name={profile.fullName} size="lg" />
              <div className="min-w-0">
                <h3 className="truncate text-lg font-semibold">{profile.fullName}</h3>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge tone="accent" className="capitalize">
                    {profile.role}
                  </Badge>
                  {profile.rating != null && (
                    <Badge>
                      <Star className="fill-warning text-warning" />{" "}
                      {profile.rating.toFixed(1)}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {profile.bio && (
              <p className="mt-4 text-sm leading-relaxed text-fg-muted">
                {profile.bio}
              </p>
            )}

            <dl className="mt-5 divide-y divide-line rounded-xl border border-line">
              {profile.phone && (
                <div className="flex items-center gap-3 px-4 py-3 text-sm">
                  <Phone className="size-4 text-fg-subtle" />
                  <dt className="text-fg-muted">Phone</dt>
                  <dd className="ml-auto break-all text-right font-medium">
                    {profile.phone}
                  </dd>
                </div>
              )}
              {profile.vehicleType && (
                <div className="flex items-center gap-3 px-4 py-3 text-sm">
                  {profile.vehicleType === "bike" ? (
                    <Motorbike className="size-4 text-fg-subtle" />
                  ) : (
                    <Car className="size-4 text-fg-subtle" />
                  )}
                  <dt className="text-fg-muted">Ride type</dt>
                  <dd className="ml-auto font-medium capitalize">
                    {profile.vehicleType}
                  </dd>
                </div>
              )}
              {profile.vehicle && (
                <div className="flex items-center gap-3 px-4 py-3 text-sm">
                  {profile.vehicleType === "bike" ? (
                    <Motorbike className="size-4 text-fg-subtle" />
                  ) : (
                    <Car className="size-4 text-fg-subtle" />
                  )}
                  <dt className="text-fg-muted">Vehicle</dt>
                  <dd className="ml-auto text-right font-medium">
                    {[profile.vehicle.makeModel, profile.vehicle.color]
                      .filter(Boolean)
                      .join(" · ")}
                  </dd>
                </div>
              )}
              {profile.trips != null && profile.trips > 0 && (
                <div className="flex justify-between px-4 py-3 text-sm">
                  <dt className="text-fg-muted">Trips</dt>
                  <dd className="font-medium tabular-nums">{profile.trips}</dd>
                </div>
              )}
              {profile.memberSince && (
                <div className="flex justify-between px-4 py-3 text-sm">
                  <dt className="text-fg-muted">Member since</dt>
                  <dd className="font-medium">{profile.memberSince}</dd>
                </div>
              )}
            </dl>
          </>
        )}
      </div>
    </dialog>
  );
}

"use client";

import Link from "next/link";
import { logout } from "@/services/auth";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/providers/AuthProvider";

export default function SettingsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await logout();
      router.replace("/login");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign out.");
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="page-kicker">Account controls</p>
          <h1>Settings</h1>
          <p>Manage your account and saved places.</p>
        </div>
      </div>
      <div className="stack settings-stack">
        <Link className="data-row" href="/app/profile">
          <span className="data-row-main">
            <strong>Account details</strong>
            <small>{user?.email || "Profile and contact information"}</small>
          </span>
          <span>→</span>
        </Link>
        <Link className="data-row" href="/app/services">
          <span className="data-row-main">
            <strong>Saved places</strong>
            <small>Home, work, and frequent destinations on this device</small>
          </span>
          <span>→</span>
        </Link>
        <section className="surface-card">
          <h2>Privacy and preferences</h2>
          <p>
            The mobile app currently shows these settings as unfinished options.
            No notification, safety, or privacy preferences are saved in its
            backend, so this web app does not claim to change them.
          </p>
        </section>
        <section className="surface-card">
          <h2>Sign out</h2>
          <p>Sign out of this browser session.</p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="secondary-button danger-button"
            onClick={() => void signOut()}
            disabled={busy}
          >
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </section>
      </div>
    </>
  );
}

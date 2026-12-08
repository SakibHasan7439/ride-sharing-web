"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ChevronRight,
  KeyRound,
  LogOut,
  MapPinned,
  UserRound,
} from "lucide-react";
import { PasswordChecklist } from "@/components/auth/PasswordChecklist";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/dialog";
import { Field, fieldAria } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/ui/toast";
import { newPasswordField } from "@/lib/validation";
import { useAuth } from "@/providers/AuthProvider";
import { changePassword, logout, sendPasswordReset } from "@/services/auth";

const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password."),
    next: newPasswordField,
    confirm: z.string().min(1, "Confirm your new password."),
  })
  .refine((values) => values.next === values.confirm, {
    path: ["confirm"],
    message: "Passwords do not match.",
  })
  .refine((values) => values.next !== values.current, {
    path: ["next"],
    message: "Choose a password you haven’t used here.",
  });
type PasswordValues = z.infer<typeof passwordSchema>;

function PasswordForm({ email }: { email: string }) {
  const toast = useToast();
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { current: "", next: "", confirm: "" },
  });
  const next = useWatch({ control, name: "next" }) ?? "";

  async function submit(values: PasswordValues) {
    setError("");
    try {
      await changePassword(values.current, values.next);
      reset();
      setOpen(false);
      toast({
        title: "Password updated",
        description: "Use your new password next time you log in.",
      });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not update your password.",
      );
    }
  }

  async function sendReset() {
    try {
      await sendPasswordReset(email);
      toast({
        title: "Reset email sent",
        description: `Check ${email} for a link to set a new password.`,
      });
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not send the reset email",
        description: cause instanceof Error ? cause.message : undefined,
      });
    }
  }

  return (
    <Card>
      <CardHeader
        icon={<KeyRound />}
        title="Password"
        description="Change the password you use to log in with email."
        action={
          !open && (
            <Button size="sm" onClick={() => setOpen(true)}>
              Change
            </Button>
          )
        }
      />
      {open ? (
        <form
          onSubmit={handleSubmit(submit)}
          noValidate
          className="grid gap-4 p-5"
        >
          {error && <Alert tone="error">{error}</Alert>}
          <Field
            label="Current password"
            htmlFor="current"
            error={errors.current?.message}
            labelAside={
              <button
                type="button"
                onClick={() => void sendReset()}
                className="text-xs text-fg-muted hover:text-accent"
              >
                Forgot it?
              </button>
            }
          >
            <PasswordInput
              {...fieldAria("current", errors.current?.message)}
              autoComplete="current-password"
              {...register("current")}
            />
          </Field>
          <Field
            label="New password"
            htmlFor="next"
            error={errors.next?.message}
          >
            <PasswordInput
              {...fieldAria("next", errors.next?.message)}
              autoComplete="new-password"
              {...register("next")}
            />
            <PasswordChecklist value={next} />
          </Field>
          <Field
            label="Confirm new password"
            htmlFor="confirm"
            error={errors.confirm?.message}
          >
            <PasswordInput
              {...fieldAria("confirm", errors.confirm?.message)}
              autoComplete="new-password"
              {...register("confirm")}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                reset();
                setError("");
                setOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={isSubmitting}>
              Update password
            </Button>
          </div>
        </form>
      ) : (
        <div className="px-5 pt-1 pb-5">
          <p className="text-xs text-fg-subtle">
            You’ll need your current password. If you’ve forgotten it, we can
            email you a reset link.
          </p>
        </div>
      )}
    </Card>
  );
}

function LinkRow({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-surface-2"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-fg-muted [&_svg]:size-4">
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{title}</span>
          <span className="block truncate text-xs text-fg-muted">
            {description}
          </span>
        </span>
        <ChevronRight className="size-4 text-fg-subtle" aria-hidden="true" />
      </Link>
    </li>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    if (
      !(await confirm({
        title: "Sign out of Jatriya?",
        description:
          "You’ll need your email and password to log back in on this browser.",
        confirmLabel: "Sign out",
      }))
    )
      return;
    setSigningOut(true);
    try {
      await logout();
      router.replace("/login");
    } catch (cause) {
      toast({
        tone: "error",
        title: "Could not sign out",
        description: cause instanceof Error ? cause.message : undefined,
      });
      setSigningOut(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Settings"
        description="Manage your account, security and saved data."
      />
      <div className="grid gap-6">
        <Card>
          <CardHeader
            title="Account"
            description={user?.email ? `Signed in as ${user.email}` : undefined}
          />
          <ul className="mt-3 divide-y divide-line border-t border-line">
            <LinkRow
              href="/app/profile"
              icon={<UserRound />}
              title="Profile"
              description="Name, phone, bio and vehicle details"
            />
            <LinkRow
              href="/app/services"
              icon={<MapPinned />}
              title="Saved places"
              description="Home, work and frequent destinations on this browser"
            />
          </ul>
        </Card>

        {user?.email && <PasswordForm email={user.email} />}

        <Card>
          <CardHeader
            icon={<LogOut />}
            title="Sign out"
            description="End your session on this browser."
            action={
              <Button
                size="sm"
                variant="danger"
                loading={signingOut}
                onClick={() => void signOut()}
              >
                Sign out
              </Button>
            }
          />
          <div className="pb-5" />
        </Card>

        <p className="text-xs leading-relaxed text-fg-subtle">
          Notification, privacy and safety preferences aren’t available yet.
          They’ll appear here once the backend supports them.
        </p>
      </div>
    </div>
  );
}

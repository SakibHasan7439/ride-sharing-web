"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { MailCheck } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input, fieldAria } from "@/components/ui/field";
import { emailField } from "@/lib/validation";
import { sendPasswordReset } from "@/services/auth";

const schema = z.object({ email: emailField });
type Values = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  async function submit(values: Values) {
    setError(null);
    try {
      await sendPasswordReset(values.email);
      setSentTo(values.email.trim());
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not send the reset email.",
      );
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="We’ll email you a secure link to choose a new password."
      footer={
        <>
          Remembered it?{" "}
          <Link
            className="font-medium text-accent hover:underline"
            href="/login"
          >
            Back to log in
          </Link>
        </>
      }
    >
      {sentTo ? (
        <div className="rounded-xl border border-line bg-surface p-5">
          <MailCheck className="size-5 text-accent" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium" role="status">
            Check your inbox
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">
            If an account exists for <span className="text-fg">{sentTo}</span>,
            a reset link is on its way. It can take a few minutes, so check your
            spam folder too.
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-4 -ml-2"
            onClick={() => setSentTo(null)}
          >
            Use a different email
          </Button>
        </div>
      ) : (
        <>
          {error && (
            <Alert tone="error" className="mb-5">
              {error}
            </Alert>
          )}
          <form
            className="grid gap-4"
            onSubmit={handleSubmit(submit)}
            noValidate
          >
            <Field
              label="Email address"
              htmlFor="email"
              error={errors.email?.message}
            >
              <Input
                {...fieldAria("email", errors.email?.message)}
                type="email"
                autoComplete="email"
                autoFocus
                placeholder="you@example.com"
                {...register("email")}
              />
            </Field>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              block
              loading={isSubmitting}
            >
              Send reset link
            </Button>
          </form>
        </>
      )}
    </AuthLayout>
  );
}

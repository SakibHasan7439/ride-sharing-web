"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input, fieldAria } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { firebaseErrorMessage } from "@/lib/firebase/errors";
import { emailField } from "@/lib/validation";
import { useAuth } from "@/providers/AuthProvider";
import { loginWithEmail } from "@/services/auth";

const schema = z.object({
  email: emailField,
  password: z
    .string()
    .min(1, "Enter your password.")
    .min(8, "Password must be at least 8 characters."),
});
type Values = z.infer<typeof schema>;

export default function LoginPage() {
  const { user, isReady, error: authError } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (isReady && user) router.replace("/app");
  }, [isReady, user, router]);

  async function submit(values: Values) {
    setError(null);
    try {
      await loginWithEmail(values.email, values.password);
      router.replace("/app");
    } catch (cause) {
      setError(
        firebaseErrorMessage(cause, "Could not sign in. Please try again."),
      );
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      description="Log in to manage your rides, packages and messages."
      footer={
        <>
          New to Jatriya?{" "}
          <Link
            className="font-medium text-accent hover:underline"
            href="/register"
          >
            Create an account
          </Link>
        </>
      }
    >
      {(error || authError) && (
        <Alert tone="error" className="mb-5">
          {error ?? authError}
        </Alert>
      )}
      <form className="grid gap-4" onSubmit={handleSubmit(submit)} noValidate>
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
        <Field
          label="Password"
          htmlFor="password"
          error={errors.password?.message}
          labelAside={
            <Link
              href="/forgot-password"
              className="text-xs text-fg-muted hover:text-accent"
            >
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            {...fieldAria("password", errors.password?.message)}
            autoComplete="current-password"
            placeholder="Enter your password"
            {...register("password")}
          />
        </Field>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          block
          loading={isSubmitting}
          className="mt-2"
        >
          {isSubmitting ? (
            "Logging in…"
          ) : (
            <>
              Log in <ArrowRight />
            </>
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}

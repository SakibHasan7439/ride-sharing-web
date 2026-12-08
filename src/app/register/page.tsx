"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, CarFront, UserRound } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { PasswordChecklist } from "@/components/auth/PasswordChecklist";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input, fieldAria } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { firebaseErrorMessage } from "@/lib/firebase/errors";
import { cn } from "@/lib/utils";
import { emailField, fullNameField, newPasswordField } from "@/lib/validation";
import { useAuth } from "@/providers/AuthProvider";
import { useSession } from "@/providers/SessionProvider";
import { registerWithEmail } from "@/services/auth";

const schema = z
  .object({
    fullName: fullNameField,
    email: emailField,
    role: z.enum(["passenger", "driver"], {
      error: "Choose passenger or driver.",
    }),
    password: newPasswordField,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });
type Input = z.input<typeof schema>;
type Values = z.output<typeof schema>;

const roles = [
  {
    value: "passenger",
    title: "Passenger",
    body: "Find a ride or a weekly package",
    icon: UserRound,
  },
  {
    value: "driver",
    title: "Driver",
    body: "Offer seats on trips you drive",
    icon: CarFront,
  },
] as const;

export default function RegisterPage() {
  const { user, isReady } = useAuth();
  const { updateDraft } = useSession();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Input, unknown, Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });
  const password = useWatch({ control, name: "password" }) ?? "";
  const role = useWatch({ control, name: "role" });

  // Already signed in → leave. Skipped mid-submit: Firebase reports the new user before the
  // onboarding draft is saved, and submit() navigates itself once it is.
  useEffect(() => {
    if (isReady && user && !isSubmitting) router.replace("/app");
  }, [isReady, user, isSubmitting, router]);

  async function submit(values: Values) {
    setError(null);
    try {
      const result = await registerWithEmail(values.email, values.password, {
        fullName: values.fullName,
        role: values.role,
      });
      sessionStorage.setItem("jatriya:draft-saved", String(result.draftSaved));
      // The session may have loaded the (still empty) remote draft while the account was being
      // created; seed it so onboarding opens with the chosen role and name.
      updateDraft({ role: values.role, fullName: values.fullName.trim() });
      router.replace("/app");
    } catch (cause) {
      setError(firebaseErrorMessage(cause, "Could not create your account."));
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      description="It takes about two minutes. You’ll add contact details next."
      footer={
        <>
          Already have an account?{" "}
          <Link
            className="font-medium text-accent hover:underline"
            href="/login"
          >
            Log in
          </Link>
        </>
      }
    >
      {error && (
        <Alert tone="error" className="mb-5">
          {error}
        </Alert>
      )}
      <form
        className="grid gap-4"
        onSubmit={handleSubmit(submit, (invalid) => {
          // RHF can't focus a radio group; move focus to the first role option so keyboard and screen reader users land on the first error.
          if (invalid.role)
            document
              .querySelector<HTMLInputElement>('input[name="role"]')
              ?.focus();
        })}
        noValidate
      >
        <fieldset className="grid gap-1.5">
          <legend className="mb-1.5 text-[13px] font-medium">
            I’m joining as
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            {roles.map(({ value, title, body, icon: Icon }) => (
              <label
                key={value}
                className={cn(
                  "relative flex cursor-pointer flex-col gap-2 rounded-xl border bg-surface p-3.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
                  role === value
                    ? "border-accent/60 bg-accent/[0.06]"
                    : "border-line-strong hover:border-fg-subtle/50",
                )}
              >
                <input
                  type="radio"
                  value={value}
                  className="sr-only"
                  aria-describedby={errors.role ? "role-error" : undefined}
                  {...register("role")}
                />
                <Icon
                  className={cn(
                    "size-[18px]",
                    role === value ? "text-accent" : "text-fg-muted",
                  )}
                  aria-hidden="true"
                />
                <span className="text-sm font-medium">{title}</span>
                <span className="text-xs leading-snug text-fg-muted">
                  {body}
                </span>
              </label>
            ))}
          </div>
          {errors.role && (
            <p id="role-error" className="text-xs text-danger" role="alert">
              {errors.role.message}
            </p>
          )}
        </fieldset>
        <Field
          label="Full name"
          htmlFor="fullName"
          error={errors.fullName?.message}
        >
          <Input
            {...fieldAria("fullName", errors.fullName?.message)}
            autoComplete="name"
            placeholder="Your full name"
            {...register("fullName")}
          />
        </Field>
        <Field
          label="Email address"
          htmlFor="email"
          error={errors.email?.message}
        >
          <Input
            {...fieldAria("email", errors.email?.message)}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...register("email")}
          />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          error={errors.password?.message}
        >
          <PasswordInput
            {...fieldAria("password", errors.password?.message)}
            autoComplete="new-password"
            placeholder="Create a password"
            {...register("password")}
          />
          <PasswordChecklist value={password} />
        </Field>
        <Field
          label="Confirm password"
          htmlFor="confirmPassword"
          error={errors.confirmPassword?.message}
        >
          <PasswordInput
            {...fieldAria("confirmPassword", errors.confirmPassword?.message)}
            autoComplete="new-password"
            placeholder="Enter it again"
            {...register("confirmPassword")}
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
            "Creating account…"
          ) : (
            <>
              Create account <ArrowRight />
            </>
          )}
        </Button>
        <p className="text-center text-xs leading-relaxed text-fg-subtle">
          By creating an account you agree to the Jatriya Terms and Privacy
          Policy.
        </p>
      </form>
    </AuthLayout>
  );
}

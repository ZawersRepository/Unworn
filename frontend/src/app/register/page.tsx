"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { PasswordField } from "@/components/auth/PasswordField";
import { TokenTag } from "@/components/TokenTag";
import { TurnstileSlot } from "@/components/TurnstileSlot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { apiClient, parseApiError } from "@/lib/api/client";

const registerSchema = z
  .object({
    display_name: z
      .string()
      .trim()
      .min(2, "Display name must be at least 2 characters.")
      .max(80, "Display name must be 80 characters or fewer."),
    email: z.string().trim().email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long.")
      .regex(/[A-Za-z]/, "Password must contain at least one letter.")
      .regex(/\d/, "Password must contain at least one digit."),
    confirm_password: z.string().min(1, "Please confirm your password."),
    accept_terms: z.boolean().refine((val) => val === true, {
      message: "You must accept the Terms of Service and Privacy Policy.",
    }),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { toast } = useToast();
  const [turnstileToken, setTurnstileToken] = React.useState("1x00000000000000000000AA");
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = React.useState<string | null>(null);
  const [resending, setResending] = React.useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      display_name: "",
      email: "",
      password: "",
      confirm_password: "",
      accept_terms: false,
    },
  });

  const passwordValue = watch("password");
  const confirmPasswordValue = watch("confirm_password");
  const acceptTermsValue = watch("accept_terms");

  async function onSubmit(values: RegisterValues) {
    setServerError(null);
    try {
      const { data, error, response } = await apiClient.POST("/auth/register", {
        body: {
          display_name: values.display_name,
          email: values.email,
          password: values.password,
          turnstile_token: turnstileToken || undefined,
        },
      });

      if (error || !data) {
        const parsed = parseApiError(response.status, error);
        if (parsed.fields?.email) {
          setError("email", { message: parsed.fields.email });
        }
        setServerError(parsed.message);
        return;
      }

      setRegisteredEmail(data.email);
      toast({
        title: "Account created",
        description: "Check your inbox to confirm your email address.",
        variant: "success",
      });
    } catch {
      setServerError("Network error while reaching the API. Start the FastAPI server on port 8000.");
    }
  }

  async function handleResend() {
    if (!registeredEmail) return;
    setResending(true);
    try {
      const { error, response } = await apiClient.POST("/auth/resend-verification", {
        body: { email: registeredEmail, turnstile_token: turnstileToken || undefined },
      });
      if (error) {
        const parsed = parseApiError(response.status, error);
        toast({ title: "Could not resend", description: parsed.message, variant: "destructive" });
      } else {
        toast({
          title: "Verification email resent",
          description: "Check Mailpit at http://localhost:8025 in local dev.",
          variant: "success",
        });
      }
    } finally {
      setResending(false);
    }
  }

  if (registeredEmail) {
    return (
      <AuthSplitShell
        title="Check your inbox"
        subtitle={`We sent a confirmation link to ${registeredEmail}.`}
        photoSrc="/demo/linen-overshirt.jpg"
        photoAlt="Olive washed linen overshirt laid flat on cream linen"
      >
        <div className="space-y-5">
          <div className="rounded-[10px] border border-line bg-paper p-5">
            <div className="flex items-start gap-3">
              <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <div className="space-y-2 text-sm text-ink">
                <p className="font-medium">Your wallet starts at 0 tokens</p>
                <div className="flex items-center gap-2">
                  <TokenTag amount={0} variant="compact" />
                  <span className="text-xs text-muted">
                    earn tokens by handing in garments at the Unworn Mall
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  You can sign in right away, though publishing listings and placing bids require
                  confirming your email first.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[10px] border border-dashed border-line bg-surface p-4 text-xs text-muted">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-ink">Local development mail</span>
              <Badge variant="outline">Mailpit STUB</Badge>
            </div>
            <p className="mt-1">
              Open{" "}
              <a
                href="http://localhost:8025"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-primary underline underline-offset-4"
              >
                localhost:8025
              </a>{" "}
              to inspect the verification email and click the confirmation link.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/login">Continue to sign in</Link>
            </Button>
            <Button variant="secondary" onClick={handleResend} disabled={resending}>
              {resending ? "Sending..." : "Resend confirmation email"}
            </Button>
          </div>
        </div>
      </AuthSplitShell>
    );
  }

  return (
    <AuthSplitShell
      title="Join Unworn"
      subtitle="Create your wardrobe account and earn tokens by handing in garments at the Unworn Mall."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError ? (
          <div
            role="alert"
            className="rounded-[10px] border border-danger/35 bg-danger/5 px-3.5 py-2.5 text-sm text-danger"
          >
            {serverError}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label htmlFor="register-name" className="block text-xs font-medium text-ink">
            Display name <span aria-hidden="true" className="text-accent">*</span>
          </label>
          <Input
            id="register-name"
            autoComplete="name"
            placeholder="Amara Khan"
            aria-required="true"
            aria-invalid={Boolean(errors.display_name)}
            aria-describedby={errors.display_name ? "register-name-error" : undefined}
            {...register("display_name")}
          />
          {errors.display_name ? (
            <p id="register-name-error" role="alert" className="text-xs text-danger">
              {errors.display_name.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-email" className="block text-xs font-medium text-ink">
            Email address <span aria-hidden="true" className="text-accent">*</span>
          </label>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="amara@example.com"
            aria-required="true"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "register-email-error" : undefined}
            {...register("email")}
          />
          {errors.email ? (
            <p id="register-email-error" role="alert" className="text-xs text-danger">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <PasswordField
          id="register-password"
          label="Password"
          autoComplete="new-password"
          placeholder="At least 8 characters, letter & digit"
          required
          aria-required="true"
          showStrength
          value={passwordValue}
          error={errors.password?.message}
          {...register("password")}
        />

        <p className="-mt-2 text-[11px] text-muted">
          Must be at least 8 characters and include at least one letter and one number.
        </p>

        <PasswordField
          id="register-confirm-password"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          required
          aria-required="true"
          value={confirmPasswordValue}
          error={errors.confirm_password?.message}
          {...register("confirm_password")}
        />

        <div className="space-y-1">
          <label
            htmlFor="register-accept-terms"
            className="flex items-start gap-2.5 text-xs leading-relaxed text-ink cursor-pointer"
          >
            <input
              id="register-accept-terms"
              type="checkbox"
              aria-required="true"
              aria-invalid={Boolean(errors.accept_terms)}
              aria-describedby={errors.accept_terms ? "register-accept-terms-error" : undefined}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-primary cursor-pointer"
              {...register("accept_terms")}
            />
            <span>
              I agree to the{" "}
              <Link href="/help" className="font-medium text-primary underline underline-offset-2">
                Terms of Service &amp; Privacy Policy
              </Link>{" "}
              (checked on submission; server-side acceptance logging is not yet enabled).
            </span>
          </label>
          {errors.accept_terms ? (
            <p id="register-accept-terms-error" role="alert" className="text-xs text-danger">
              {errors.accept_terms.message}
            </p>
          ) : null}
        </div>

        <TurnstileSlot onToken={setTurnstileToken} />

        <Button
          type="submit"
          className="w-full"
          disabled={isSubmitting || !acceptTermsValue}
        >
          {isSubmitting ? "Creating account..." : "Create account"}
        </Button>

        <p className="text-center text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthSplitShell>
  );
}

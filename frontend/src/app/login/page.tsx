"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { PasswordField } from "@/components/auth/PasswordField";
import { TurnstileSlot } from "@/components/TurnstileSlot";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { apiClient, parseApiError } from "@/lib/api/client";
import { ME_QUERY_KEY } from "@/lib/api/hooks";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

type LoginValues = z.infer<typeof loginSchema>;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [turnstileToken, setTurnstileToken] = React.useState("1x00000000000000000000AA");
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const passwordValue = watch("password");

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    try {
      const { data, error, response } = await apiClient.POST("/auth/login", {
        body: {
          email: values.email,
          password: values.password,
          turnstile_token: turnstileToken || undefined,
        },
      });

      if (error || !data) {
        setServerError(parseApiError(response.status, error).message);
        return;
      }

      await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      toast({
        title: `Welcome back, ${data.display_name}`,
        description: "Signed in. Your session will persist until you sign out.",
        variant: "success",
      });

      const nextParam = searchParams.get("next");
      if (nextParam && nextParam.startsWith("/")) {
        router.push(nextParam);
      } else if (!data.onboarding_done) {
        router.push("/onboarding");
      } else {
        router.push("/browse");
      }
    } catch {
      setServerError("Network error while reaching the API. Start the FastAPI server on port 8000.");
    }
  }

  return (
    <AuthSplitShell
      title="Welcome back"
      subtitle="Sign in to check your token balance, active bids, and wardrobe matches."
      photoSrc="/demo/oatmeal-cardigan.jpg"
      photoAlt="Oatmeal cable-knit merino cardigan folded on natural linen"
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
          <label htmlFor="login-email" className="block text-xs font-medium text-ink">
            Email address <span aria-hidden="true" className="text-accent">*</span>
          </label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="amara@example.com"
            aria-required="true"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            {...register("email")}
          />
          {errors.email ? (
            <p id="login-email-error" role="alert" className="text-xs text-danger">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <PasswordField
          id="login-password"
          label="Password"
          autoComplete="current-password"
          placeholder="Your password"
          required
          aria-required="true"
          value={passwordValue}
          error={errors.password?.message}
          {...register("password")}
        />

        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>

        <TurnstileSlot onToken={setTurnstileToken} />

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </Button>

        <p className="text-center text-sm text-muted">
          New to Unworn?{" "}
          <Link href="/register" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthSplitShell>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={<div className="py-12 text-center text-sm text-muted">Loading...</div>}>
      <LoginForm />
    </React.Suspense>
  );
}

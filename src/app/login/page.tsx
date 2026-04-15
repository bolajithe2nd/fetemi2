"use client";

import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const DEMO_ACCOUNTS = [
  {
    label: "Admin",
    email: "admin@fetemi.com",
    password: "Password123",
  },
  // {
  //   label: "Creator",
  //   email: "bellobolajithe2nd@gmail.com",
  //   password: "YZ_IPGRKt-CJnuvRhQMY8w",
  // },
] as const;

function safeCallbackUrl(raw: string | null): string {
  if (!raw) return "/dashboard";
  try {
    let path = raw;
    if (raw.startsWith("http://") || raw.startsWith("https://")) {
      const u = new URL(raw);
      path = `${u.pathname}${u.search}${u.hash}`;
    }
    if (path === "/" || path.startsWith("/login")) return "/dashboard";
    if (!path.startsWith("/") || path.startsWith("//")) return "/dashboard";
    return path;
  } catch {
    return "/dashboard";
  }
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safeCallbackUrl(searchParams.get("callbackUrl"));
  const authError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(
    authError ? "Sign in failed. Check your email and password." : null,
  );
  const fillDemoAccount = (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(account.email);
    setPassword(account.password);
    setMessage(null);
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const result = await signIn("credentials", {
      email: email.trim().toLowerCase(),
      password,
      redirect: false,
      callbackUrl,
    });

    setLoading(false);

    if (!result?.ok || result.error) {
      setMessage("Invalid email or password, or your account is not set up.");
      return;
    }

    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-sm flex-col justify-center px-4">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">
          F
        </div>
        <h1 className="text-xl font-semibold tracking-tight">ContentFlow</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Fetemi · Sign in to continue
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-medium">
            Password
          </label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {message ? (
          <p className="text-sm text-destructive" role="alert">
            {message}
          </p>
        ) : null}

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="mt-6 rounded-lg border bg-muted/30 p-3">
        <p className="text-xs font-medium text-foreground">Demo accounts</p>
        <div className="mt-2 space-y-2">
          {DEMO_ACCOUNTS.map((account) => (
            <div
              key={account.email}
              className="rounded-md border bg-background p-2 text-xs"
            >
              <p>
                <span className="font-medium">{account.label}</span>:{" "}
                {account.email}
              </p>
              <p>Password: {account.password}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2 h-7 text-xs"
                onClick={() => fillDemoAccount(account)}
              >
                Use this account
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-muted-foreground">
          Loading…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export default function PendingPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center px-4 text-center">
      <h1 className="text-xl font-semibold tracking-tight">Access pending</h1>
      <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
        Your account is not approved yet. Ask a Fetemi admin to approve your
        access in Supabase, then sign out and sign in again.
      </p>
      <Button
        className="mt-8"
        variant="outline"
        type="button"
        onClick={() => signOut({ callbackUrl: "/login" })}
      >
        Sign out
      </Button>
    </div>
  );
}

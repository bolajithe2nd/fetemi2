"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ContentStatus } from "@/generated/prisma/enums";

export default function DashboardPage() {
  const [counts, setCounts] = useState<Record<ContentStatus, number> | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch("/api/drafts");
        if (!r.ok || cancelled) return;
        const data = (await r.json()) as {
          drafts: { status: ContentStatus }[];
        };
        const next = {
          DRAFT: 0,
          PENDING_REVIEW: 0,
          APPROVED: 0,
          REJECTED: 0,
        } as Record<ContentStatus, number>;
        for (const d of data.drafts ?? []) {
          next[d.status] = (next[d.status] ?? 0) + 1;
        }
        if (!cancelled) setCounts(next);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Overview of your content drafts.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(
          [
            ["DRAFT", "Drafts"],
            ["PENDING_REVIEW", "In review"],
            ["APPROVED", "Approved"],
            ["REJECTED", "Rejected"],
          ] as const
        ).map(([key, label]) => (
          <Card key={key}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tabular-nums">
                {counts ? counts[key] : "—"}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/create" className={cn(buttonVariants())}>
          New content
        </Link>
        <Link
          href="/drafts"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          View my drafts
        </Link>
      </div>
    </div>
  );
}

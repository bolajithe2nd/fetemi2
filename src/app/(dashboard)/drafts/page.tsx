"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ContentStatus } from "@/generated/prisma/enums";

type Row = {
  id: string;
  title: string | null;
  status: ContentStatus;
  updatedAt: string;
};

export default function DraftsPage() {
  const [drafts, setDrafts] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch("/api/drafts");
        if (!r.ok || cancelled) return;
        const data = (await r.json()) as { drafts: Row[] };
        if (!cancelled) setDrafts(data.drafts ?? []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My drafts</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Continue editing or track review status.
          </p>
        </div>
        <Link href="/create" className={cn(buttonVariants())}>
          New
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : drafts.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No drafts yet</CardTitle>
            <CardDescription>
              Start from Create to generate content.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/create" className={cn(buttonVariants())}>
              Create content
            </Link>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {drafts.map((d) => (
            <li key={d.id}>
              <Card>
                <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-2">
                  <div>
                    <CardTitle className="text-base">
                      {d.title || "Untitled draft"}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Updated{" "}
                      {new Date(d.updatedAt).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </CardDescription>
                  </div>
                  <Badge variant="secondary">{d.status.replace("_", " ")}</Badge>
                </CardHeader>
                <CardContent>
                  <Link
                    href={`/create?draftId=${d.id}`}
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                  >
                    Open
                  </Link>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

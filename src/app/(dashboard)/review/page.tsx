"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import type { ContentStatus } from "@/generated/prisma/enums";

type Row = {
  id: string;
  title: string | null;
  status: ContentStatus;
  updatedAt: string;
  createdBy: { email: string };
};

export default function ReviewPage() {
  const [drafts, setDrafts] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejectReason, setRejectReason] = useState<Record<string, string>>({});

  const load = () => {
    void (async () => {
      try {
        const r = await fetch("/api/drafts?review=1");
        if (!r.ok) return;
        const data = (await r.json()) as { drafts: Row[] };
        setDrafts(data.drafts ?? []);
      } finally {
        setLoading(false);
      }
    })();
  };

  useEffect(() => {
    load();
  }, []);

  async function approve(id: string) {
    const r = await fetch(`/api/drafts/${id}/approve`, { method: "POST" });
    if (!r.ok) {
      toast.error("Approve failed");
      return;
    }
    toast.success("Approved");
    load();
  }

  async function reject(id: string) {
    const reason = rejectReason[id] ?? "";
    const r = await fetch(`/api/drafts/${id}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    if (!r.ok) {
      toast.error("Reject failed");
      return;
    }
    toast.success("Rejected");
    load();
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Review queue</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Approve or reject drafts submitted by creators.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : drafts.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing pending review.</p>
      ) : (
        <ul className="space-y-4">
          {drafts.map((d) => (
            <li key={d.id}>
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">
                        {d.title || "Untitled"}
                      </CardTitle>
                      <CardDescription>
                        By {d.createdBy.email} ·{" "}
                        {new Date(d.updatedAt).toLocaleString()}
                      </CardDescription>
                    </div>
                    <Badge>{d.status.replace("_", " ")}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Link
                    href={`/create?draftId=${d.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                  >
                    Preview in new tab
                  </Link>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => void approve(d.id)}>
                      Approve
                    </Button>
                  </div>
                  <div className="space-y-2">
                    <Textarea
                      placeholder="Rejection note (optional)"
                      value={rejectReason[d.id] ?? ""}
                      onChange={(e) =>
                        setRejectReason((prev) => ({
                          ...prev,
                          [d.id]: e.target.value,
                        }))
                      }
                      rows={2}
                      className="text-sm"
                    />
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => void reject(d.id)}
                    >
                      Reject
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import type { UserRole } from "@/generated/prisma/enums";

type UserRow = {
  id: string;
  email: string;
  role: UserRole;
  approved: boolean;
  mustChangePassword: boolean;
  createdAt: string;
};

export default function MembersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [lastTempPassword, setLastTempPassword] = useState<string | null>(null);

  const load = () => {
    void (async () => {
      try {
        const r = await fetch("/api/admin/members");
        if (!r.ok) return;
        const data = (await r.json()) as { users: UserRow[] };
        setUsers(data.users ?? []);
      } finally {
        setLoading(false);
      }
    })();
  };

  useEffect(() => {
    load();
  }, []);

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    setLastTempPassword(null);
    const r = await fetch("/api/admin/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), role: "CREATOR" }),
    });
    if (!r.ok) {
      const j = (await r.json().catch(() => null)) as { error?: string };
      toast.error(j?.error ?? "Failed to add member");
      return;
    }
    const data = (await r.json()) as { temporaryPassword?: string };
    setEmail("");
    toast.success("Member created");
    if (data.temporaryPassword) {
      setLastTempPassword(data.temporaryPassword);
    }
    load();
  }

  async function resetPassword(id: string) {
    const r = await fetch(`/api/admin/members/${id}/reset-password`, {
      method: "POST",
    });
    if (!r.ok) {
      toast.error("Reset failed");
      return;
    }
    const data = (await r.json()) as { temporaryPassword?: string };
    if (data.temporaryPassword) {
      setLastTempPassword(data.temporaryPassword);
      toast.success("New temporary password generated — copy below.");
    }
    load();
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-8 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Members</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Invite creators by email. They receive a one-time password to copy and
          share.
        </p>
      </div>

      {lastTempPassword ? (
        <Card className="border-amber-500/50 bg-amber-500/5">
          <CardHeader>
            <CardTitle className="text-base">Temporary password</CardTitle>
            <CardDescription>
              Copy now — it won&apos;t be shown again.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <code className="block rounded-md bg-muted px-3 py-2 text-sm font-mono break-all">
              {lastTempPassword}
            </code>
            <Button
              type="button"
              variant="secondary"
              className="mt-2"
              onClick={() => {
                void navigator.clipboard.writeText(lastTempPassword);
                toast.success("Copied");
              }}
            >
              Copy
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add member</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={addMember} className="flex flex-col gap-3 sm:flex-row">
            <Input
              type="email"
              placeholder="email@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="flex-1"
            />
            <Button type="submit">Invite</Button>
          </form>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-sm font-medium text-muted-foreground mb-3">
          All users
        </h2>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <ul className="space-y-2">
            {users.map((u) => (
              <li
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
              >
                <div>
                  <span className="font-medium">{u.email}</span>{" "}
                  <Badge variant="outline" className="ml-2">
                    {u.role}
                  </Badge>
                  {!u.approved ? (
                    <Badge variant="destructive" className="ml-1">
                      inactive
                    </Badge>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => void resetPassword(u.id)}
                >
                  Reset password
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

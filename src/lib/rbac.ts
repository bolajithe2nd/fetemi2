import type { Session } from "next-auth";
import type { UserRole } from "@/generated/prisma/enums";
import { auth } from "@/auth";
import { NextResponse } from "next/server";

export function isAdmin(role: UserRole | undefined): boolean {
  return role === "ADMIN";
}

export function canPublishDraft(
  session: Session | null,
  draft: { status: string; createdById: string },
): boolean {
  if (!session?.user?.approved) return false;
  if (draft.status !== "APPROVED") return false;
  if (session.user.role === "ADMIN") return true;
  return draft.createdById === session.user.id;
}

export async function requireApprovedSession(): Promise<
  | { session: Session; error: null }
  | { session: null; error: NextResponse }
> {
  const session = await auth();
  if (!session?.user?.approved) {
    return {
      session: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { session, error: null };
}

export async function requireAdmin(): Promise<
  | { session: Session; error: null }
  | { session: null; error: NextResponse }
> {
  const gate = await requireApprovedSession();
  if (gate.error) return gate;
  if (!isAdmin(gate.session.user.role)) {
    return {
      session: null,
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { session: gate.session, error: null };
}

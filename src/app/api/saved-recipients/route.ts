import { NextResponse } from "next/server";
import { requireApprovedSession } from "@/lib/rbac";
import { looksLikeEmail } from "@/lib/email-recipients";

function normalizeSaved(emails: unknown): string[] {
  if (!Array.isArray(emails)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of emails) {
    if (typeof item !== "string") continue;
    const t = item.trim().toLowerCase();
    if (!t || !looksLikeEmail(t) || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out.sort((a, b) => a.localeCompare(b));
}

export async function GET() {
  const gate = await requireApprovedSession();
  if (gate.error) return gate.error;
  const session = gate.session;
  if (!session.user.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prisma } = await import("@/lib/prisma");
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { savedRecipientEmails: true },
  });

  return NextResponse.json({
    emails: user?.savedRecipientEmails ?? [],
  });
}

export async function POST(request: Request) {
  const gate = await requireApprovedSession();
  if (gate.error) return gate.error;
  const session = gate.session;
  if (!session.user.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const merge = (body as { merge?: unknown })?.merge;
  const merged = normalizeSaved(merge);
  if (merged.length === 0) {
    return NextResponse.json(
      { error: "Provide merge: string[] with at least one valid email" },
      { status: 400 },
    );
  }

  const { prisma } = await import("@/lib/prisma");
  const existing = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { savedRecipientEmails: true },
  });

  const combined = normalizeSaved([
    ...(existing?.savedRecipientEmails ?? []),
    ...merged,
  ]);

  await prisma.user.update({
    where: { id: session.user.id },
    data: { savedRecipientEmails: combined },
  });

  return NextResponse.json({ emails: combined });
}

export async function DELETE(request: Request) {
  const gate = await requireApprovedSession();
  if (gate.error) return gate.error;
  const session = gate.session;
  if (!session.user.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const raw = url.searchParams.get("email");
  const target = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!target || !looksLikeEmail(target)) {
    return NextResponse.json(
      { error: "Query ?email= is required with a valid address" },
      { status: 400 },
    );
  }

  const { prisma } = await import("@/lib/prisma");
  const existing = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { savedRecipientEmails: true },
  });

  const next = (existing?.savedRecipientEmails ?? []).filter(
    (e) => e.toLowerCase() !== target,
  );

  await prisma.user.update({
    where: { id: session.user.id },
    data: { savedRecipientEmails: next },
  });

  return NextResponse.json({ emails: next });
}

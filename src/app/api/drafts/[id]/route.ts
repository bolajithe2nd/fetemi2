import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedSession } from "@/lib/rbac";
import { isContentDraftPayload } from "@/lib/draft-payload";
import { isAdmin } from "@/lib/rbac";
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireApprovedSession();
  if (gate.error) return gate.error;

  const { id } = await ctx.params;
  const draft = await prisma.contentDraft.findUnique({ where: { id } });
  if (!draft) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (
    draft.createdById !== gate.session.user.id &&
    !isAdmin(gate.session.user.role)
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(draft);
}

export async function PATCH(request: Request, ctx: Ctx) {
  const gate = await requireApprovedSession();
  if (gate.error) return gate.error;

  const { id } = await ctx.params;
  const draft = await prisma.contentDraft.findUnique({ where: { id } });
  if (!draft) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (
    draft.createdById !== gate.session.user.id &&
    !isAdmin(gate.session.user.role)
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const b = body as {
    payload?: unknown;
    title?: unknown;
  };

  const data: {
    payload?: object;
    title?: string | null;
  } = {};

  if (b.payload !== undefined) {
    if (!isContentDraftPayload(b.payload)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    data.payload = b.payload;
  }

  if (typeof b.title === "string") {
    data.title = b.title.slice(0, 200);
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No updates" }, { status: 400 });
  }

  const updated = await prisma.contentDraft.update({
    where: { id },
    data,
  });

  return NextResponse.json(updated);
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const gate = await requireApprovedSession();
  if (gate.error) return gate.error;

  const { id } = await ctx.params;
  const draft = await prisma.contentDraft.findUnique({ where: { id } });
  if (!draft) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (
    draft.createdById !== gate.session.user.id &&
    !isAdmin(gate.session.user.role)
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.contentDraft.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

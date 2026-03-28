import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  defaultPayload,
  hasGeneratedContent,
  isContentDraftPayload,
} from "@/lib/draft-payload";
import { isAdmin, requireApprovedSession } from "@/lib/rbac";

export async function GET(request: Request) {
  const gate = await requireApprovedSession();
  if (gate.error) return gate.error;

  const { searchParams } = new URL(request.url);
  const reviewQueue = searchParams.get("review") === "1";

  if (reviewQueue) {
    if (!isAdmin(gate.session.user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const rows = await prisma.contentDraft.findMany({
      where: { status: "PENDING_REVIEW" },
      orderBy: { updatedAt: "desc" },
      include: {
        createdBy: { select: { email: true } },
      },
    });
    return NextResponse.json({ drafts: rows });
  }

  const rows = await prisma.contentDraft.findMany({
    where: { createdById: gate.session.user.id },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ drafts: rows });
}

export async function POST(request: Request) {
  const gate = await requireApprovedSession();
  if (gate.error) return gate.error;

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    /* empty body ok */
  }

  const initial = (body as { payload?: unknown })?.payload;
  const payload = isContentDraftPayload(initial)
    ? initial
    : defaultPayload();

  if (!hasGeneratedContent(payload)) {
    return NextResponse.json(
      {
        error:
          "Content must be generated before a draft can be saved. Complete generation first.",
      },
      { status: 400 },
    );
  }

  const title =
    typeof (body as { title?: unknown })?.title === "string"
      ? (body as { title: string }).title.slice(0, 200)
      : null;

  const draft = await prisma.contentDraft.create({
    data: {
      createdById: gate.session.user.id,
      status: "DRAFT",
      payload,
      title,
    },
  });

  return NextResponse.json(draft);
}

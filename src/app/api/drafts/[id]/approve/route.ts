import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/rbac";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  const { id } = await ctx.params;
  const draft = await prisma.contentDraft.findUnique({ where: { id } });
  if (!draft) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (draft.status !== "PENDING_REVIEW") {
    return NextResponse.json(
      { error: "Only pending drafts can be approved." },
      { status: 400 },
    );
  }

  const updated = await prisma.contentDraft.update({
    where: { id },
    data: {
      status: "APPROVED",
      reviewedById: gate.session.user.id,
      reviewedAt: new Date(),
      rejectionReason: null,
    },
  });
  return NextResponse.json(updated);
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApprovedSession } from "@/lib/rbac";

type Ctx = { params: Promise<{ id: string }> };

/** Creator submits draft for admin review. */
export async function POST(_request: Request, ctx: Ctx) {
  const gate = await requireApprovedSession();
  if (gate.error) return gate.error;

  const { id } = await ctx.params;
  const draft = await prisma.contentDraft.findUnique({ where: { id } });
  if (!draft) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (draft.createdById !== gate.session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (draft.status !== "DRAFT" && draft.status !== "REJECTED") {
    return NextResponse.json(
      { error: "Only draft or rejected items can be submitted." },
      { status: 400 },
    );
  }

  const updated = await prisma.contentDraft.update({
    where: { id },
    data: { status: "PENDING_REVIEW" },
  });
  return NextResponse.json(updated);
}

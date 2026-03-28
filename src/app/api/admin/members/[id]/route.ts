import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/rbac";
import type { UserRole } from "@/generated/prisma/enums";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  const { id } = await ctx.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const b = body as {
    approved?: unknown;
    role?: unknown;
  };

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const data: { approved?: boolean; role?: UserRole } = {};

  if (typeof b.approved === "boolean") {
    data.approved = b.approved;
  }

  if (b.role === "ADMIN" || b.role === "CREATOR") {
    data.role = b.role;
  }

  if (data.role === "CREATOR" || data.approved === false) {
    const adminCount = await prisma.user.count({
      where: { role: "ADMIN", approved: true },
    });
    const wouldRemoveLastAdmin =
      target.role === "ADMIN" &&
      target.approved &&
      (data.role === "CREATOR" || data.approved === false) &&
      adminCount <= 1;
    if (wouldRemoveLastAdmin) {
      return NextResponse.json(
        { error: "Cannot remove or demote the last admin." },
        { status: 400 },
      );
    }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No updates" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      email: true,
      role: true,
      approved: true,
      mustChangePassword: true,
      createdAt: true,
    },
  });

  return NextResponse.json(updated);
}

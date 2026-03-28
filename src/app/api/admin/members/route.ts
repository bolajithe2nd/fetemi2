import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/rbac";
import { generateTempPassword } from "@/lib/password";
import type { UserRole } from "@/generated/prisma/enums";

export async function GET() {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      email: true,
      role: true,
      approved: true,
      mustChangePassword: true,
      createdAt: true,
    },
  });
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (gate.error) return gate.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const emailRaw = (body as { email?: unknown }).email;
  const roleRaw = (body as { role?: unknown }).role;
  const email =
    typeof emailRaw === "string" ? emailRaw.trim().toLowerCase() : "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  const role: UserRole =
    roleRaw === "ADMIN" ? "ADMIN" : "CREATOR";

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "A user with this email already exists." },
      { status: 409 },
    );
  }

  const temporaryPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role,
      approved: true,
      mustChangePassword: true,
    },
    select: {
      id: true,
      email: true,
      role: true,
      approved: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    user,
    temporaryPassword,
  });
}

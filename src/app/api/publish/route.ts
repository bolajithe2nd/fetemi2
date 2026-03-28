import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canPublishDraft, requireApprovedSession } from "@/lib/rbac";

export async function POST(request: Request) {
  const gate = await requireApprovedSession();
  if (gate.error) return gate.error;
  const session = gate.session;

  try {
    const body = await request.json();
    const {
      draftId,
      channel,
      action,
      scheduled_at,
      linkedin,
      email,
    } = body as {
      draftId?: string;
      channel: string;
      action: string;
      scheduled_at?: string;
      linkedin?: { body: string; hashtags: string[] };
      email?: {
        subject: string;
        preview_text: string;
        body: string;
        recipients?: string[];
      };
    };

    if (!draftId || typeof draftId !== "string") {
      return NextResponse.json(
        { error: "draftId is required for publish." },
        { status: 400 },
      );
    }

    const draft = await prisma.contentDraft.findUnique({
      where: { id: draftId },
    });
    if (!draft) {
      return NextResponse.json({ error: "Draft not found" }, { status: 404 });
    }
    if (!canPublishDraft(session, draft)) {
      return NextResponse.json(
        { error: "Publish not allowed for this draft." },
        { status: 403 },
      );
    }

    if (!channel || !action) {
      return NextResponse.json(
        { error: "Missing required fields: channel and action" },
        { status: 400 },
      );
    }

    if (action === "schedule" && !scheduled_at) {
      return NextResponse.json(
        { error: "scheduled_at is required when action is 'schedule'" },
        { status: 400 },
      );
    }

    if (channel === "linkedin") {
      if (
        !linkedin ||
        typeof linkedin.body !== "string" ||
        !Array.isArray(linkedin.hashtags)
      ) {
        return NextResponse.json(
          { error: "linkedin payload with body and hashtags is required" },
          { status: 400 },
        );
      }
    }

    if (channel === "email") {
      if (
        !email ||
        typeof email.subject !== "string" ||
        typeof email.preview_text !== "string" ||
        typeof email.body !== "string"
      ) {
        return NextResponse.json(
          {
            error:
              "email payload with subject, preview_text, and body is required",
          },
          { status: 400 },
        );
      }
      if (
        !Array.isArray(email.recipients) ||
        email.recipients.length === 0 ||
        !email.recipients.every(
          (r) => typeof r === "string" && r.trim().length > 0,
        )
      ) {
        return NextResponse.json(
          {
            error:
              "email.recipients must be a non-empty array of email strings",
          },
          { status: 400 },
        );
      }
    }

    const n8nResponse = await fetch(
      "https://cohort2pod2.app.n8n.cloud/webhook/8d7ab415-360c-4908-b96a-ec98cd9ebb08",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          action,
          scheduled_at,
          linkedin,
          email,
        }),
        signal: AbortSignal.timeout(30000),
      },
    );

    if (!n8nResponse.ok) {
      throw new Error(`n8n error: ${n8nResponse.status}`);
    }

    const data = await n8nResponse.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Failed to publish content. Please try again." },
      { status: 500 },
    );
  }
}

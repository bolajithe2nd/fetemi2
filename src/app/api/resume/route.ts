import { NextResponse } from "next/server";
import { requireApprovedSession } from "@/lib/rbac";

export async function POST(request: Request) {
  const gate = await requireApprovedSession();
  if (gate.error) return gate.error;

  try {
    const body = await request.json();
    const { selected_draft_id, selected_draft, n8n_resume_url } = body as {
      selected_draft_id: string;
      selected_draft: {
        title: string;
        excerpt: string;
        angle: string;
      };
      n8n_resume_url: string;
    };

    if (!selected_draft_id || !selected_draft || !n8n_resume_url) {
      // if (!selected_draft_id || !selected_draft) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const n8nResponse = await fetch(
      // "https://cohort2pod2.app.n8n.cloud/webhook/95825c33-1b18-4149-a25a-3afc5ab33348",
      n8n_resume_url,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selected_draft_id,
          draft_title: selected_draft.title,
          draft_excerpt: selected_draft.excerpt,
          draft_angle: selected_draft.angle,
          selected_draft,
        }),
        signal: AbortSignal.timeout(60000),
      },
    );

    const text = await n8nResponse.text();
    // console.log("n8n status:", n8nResponse.status);
    // console.log("n8n response:", text);

    if (!n8nResponse.ok) {
      throw new Error(`n8n error: ${n8nResponse.status} - ${text}`);
    }

    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`n8n returned non-JSON response: ${text}`);
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error(error);
    console.error("Adaptation Error:", error);

    return NextResponse.json(
      { error: "Failed to adapt content", details: String(error) },
      { status: 500 },
    );
  }
}

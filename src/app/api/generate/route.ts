import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type, content } = body as { type: string; content: string };

    if (!type || !content) {
      return NextResponse.json(
        { error: "Missing required fields: type and content" },
        { status: 400 },
      );
    }

    const n8nResponse = await fetch(
      "https://cohort2pod1.app.n8n.cloud/webhook/9b99eebc-3a8c-4b9f-a5ef-3c00e63a1794",
      // "https://cohort2pod2.app.n8n.cloud/webhook/9b99eebc-3a8c-4b9f-a5ef-3c00e63a1794",
      // "https://cohort2pod2.app.n8n.cloud/webhook-test/9b99eebc-3a8c-4b9f-a5ef-3c00e63a1794",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, content }),
        signal: AbortSignal.timeout(60000),
      },
    );

    if (!n8nResponse.ok) {
      throw new Error(`n8n error: ${n8nResponse.status}`);
    }

    const data = await n8nResponse.json();

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Failed to generate drafts. Please try again." },
      { status: 500 },
    );
  }
}

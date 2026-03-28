import { NextResponse } from "next/server";

const LOG = "[api/generate]";

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch (parseErr) {
      console.error(`${LOG} invalid JSON body`, parseErr);
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { type, content } = body as { type: string; content: string };

    if (!type || !content) {
      console.warn(`${LOG} missing fields`, {
        hasType: !!type,
        hasContent: !!content,
      });
      return NextResponse.json(
        { error: "Missing required fields: type and content" },
        { status: 400 },
      );
    }

    console.info(`${LOG} calling n8n`, {
      type,
      contentLength: content.length,
      contentPreview: content.slice(0, 120),
    });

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

    const responseText = await n8nResponse.text();

    console.info(`${LOG} n8n response`, {
      status: n8nResponse.status,
      ok: n8nResponse.ok,
      bodyPreview: responseText.slice(0, 500),
      bodyLength: responseText.length,
    });

    if (!n8nResponse.ok) {
      console.error(`${LOG} n8n HTTP error`, {
        status: n8nResponse.status,
        body: responseText.slice(0, 2000),
      });
      throw new Error(
        `n8n error: ${n8nResponse.status} — ${responseText.slice(0, 200)}`,
      );
    }

    let data: unknown;
    try {
      data = JSON.parse(responseText);
    } catch (jsonErr) {
      console.error(`${LOG} n8n returned non-JSON`, {
        preview: responseText.slice(0, 1000),
        jsonErr,
      });
      throw new Error("n8n response was not valid JSON");
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error(
      `${LOG} failed`,
      err instanceof Error ? err.message : err,
    );
    if (err instanceof Error && err.stack) {
      console.error(`${LOG} stack`, err.stack);
    }
    return NextResponse.json(
      { error: "Failed to generate drafts. Please try again." },
      { status: 500 },
    );
  }
}

import type {
  Draft,
  AdaptedContent,
  EmailContent,
  LinkedInContent,
} from "./store";

// --- Request types ---

export type GenerateRequest = {
  type: "idea" | "url";
  content: string;
};

export type SelectDraftRequest = {
  selected_draft_id: "A" | "B" | "C";
  selected_draft: {
    title: string;
    excerpt: string;
    angle: string;
  };
  n8n_resume_url: string;
};

export type PublishRequest = {
  /** Persisted content draft; publish allowed only when status is APPROVED. */
  draftId: string;
  channel: "linkedin" | "email";
  action: "now" | "schedule";
  scheduled_at?: string; // ISO datetime
  /** Edited snapshot for the channel being published (sent to the server / n8n). */
  linkedin?: LinkedInContent;
  email?: EmailContent;
};

// --- Response types ---

export type GenerateResponse = {
  run_id: string;
  resume_url: string;
  n8n_resume_url: string;
  drafts: Draft[];
};

export type ResumeResponse = AdaptedContent;

function normalizeResumeResponse(raw: unknown): AdaptedContent {
  if (!raw || typeof raw !== "object") {
    throw new Error("Adaptation response was not a valid object.");
  }
  const data = raw as Record<string, unknown>;
  const li = data.linkedin as Record<string, unknown> | undefined;
  const em = data.email as Record<string, unknown> | undefined;
  if (!li || !em) {
    throw new Error("Adaptation response is missing linkedin or email.");
  }
  const hashtags = Array.isArray(li.hashtags)
    ? li.hashtags.filter((x): x is string => typeof x === "string")
    : [];
  const recipients = Array.isArray(em.recipients)
    ? em.recipients
        .filter((x): x is string => typeof x === "string")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  return {
    linkedin: {
      body: typeof li.body === "string" ? li.body : "",
      hashtags,
    },
    email: {
      subject: typeof em.subject === "string" ? em.subject : "",
      preview_text:
        typeof em.preview_text === "string" ? em.preview_text : "",
      body: typeof em.body === "string" ? em.body : "",
      recipients,
    },
  };
}

export type PublishResponse = {
  success: boolean;
  message: string;
};

// --- Fetch wrappers ---

async function request<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.error ?? `Request failed with status ${res.status}`
    );
  }

  return res.json() as Promise<T>;
}

function sanitizeExpressionString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.startsWith("=") ? value.slice(1) : value;
}

function isDraftShape(value: unknown): value is Omit<
  Draft,
  "id" | "body" | "slug" | "focus_keyword" | "secondary_keywords" | "h2_headings"
> & {
  id?: string;
  body?: string;
  slug?: string;
  focus_keyword?: string;
  secondary_keywords?: unknown;
  h2_headings?: unknown;
} {
  if (!value || typeof value !== "object") return false;
  const maybe = value as Record<string, unknown>;
  return (
    typeof maybe.angle === "string" &&
    typeof maybe.title === "string" &&
    typeof maybe.excerpt === "string" &&
    typeof maybe.seo_meta === "string" &&
    (maybe.body === undefined || typeof maybe.body === "string") &&
    (maybe.slug === undefined || typeof maybe.slug === "string") &&
    (maybe.focus_keyword === undefined || typeof maybe.focus_keyword === "string")
  );
}

function normalizeStringList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out = value
    .filter((x): x is string => typeof x === "string")
    .map((s) => s.trim())
    .filter(Boolean);
  return out.length > 0 ? out : undefined;
}

function optionalTrimmedString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const t = value.trim();
  return t.length > 0 ? t : undefined;
}

function normalizeDrafts(rawDrafts: unknown): Draft[] {
  let parsedDrafts: unknown = rawDrafts;

  if (typeof rawDrafts === "string") {
    const sanitized = sanitizeExpressionString(rawDrafts) ?? rawDrafts;
    try {
      parsedDrafts = JSON.parse(sanitized);
    } catch {
      // If n8n returns "=[object Object],..." this cannot be recovered client-side.
      throw new Error(
        "Generate response has invalid drafts format. Please update n8n to return drafts as a JSON array, not an expression string.",
      );
    }
  }

  if (!Array.isArray(parsedDrafts)) {
    throw new Error("Generate response is missing a valid drafts array.");
  }

  const ids: Array<Draft["id"]> = ["A", "B", "C"];
  const drafts = parsedDrafts
    .filter(isDraftShape)
    .slice(0, 3)
    .map((draft, index) => {
      const body =
        typeof draft.body === "string" && draft.body.trim().length > 0
          ? draft.body.trim()
          : undefined;
      const slug = optionalTrimmedString(draft.slug);
      const focus_keyword = optionalTrimmedString(draft.focus_keyword);
      const secondary_keywords = normalizeStringList(draft.secondary_keywords);
      const h2_headings = normalizeStringList(draft.h2_headings);
      return {
        id:
          draft.id === "A" || draft.id === "B" || draft.id === "C"
            ? draft.id
            : ids[index] ?? "A",
        angle: draft.angle,
        title: draft.title,
        excerpt: draft.excerpt,
        ...(body !== undefined ? { body } : {}),
        seo_meta: draft.seo_meta,
        ...(slug !== undefined ? { slug } : {}),
        ...(focus_keyword !== undefined ? { focus_keyword } : {}),
        ...(secondary_keywords !== undefined ? { secondary_keywords } : {}),
        ...(h2_headings !== undefined ? { h2_headings } : {}),
      };
    });

  if (drafts.length === 0) {
    throw new Error("Generate response does not include any usable drafts.");
  }

  return drafts;
}

function normalizeGenerateResponse(raw: unknown): GenerateResponse {
  if (!raw || typeof raw !== "object") {
    throw new Error("Generate response was not a valid object.");
  }

  const data = raw as Record<string, unknown>;
  const runId = sanitizeExpressionString(data.run_id) ?? "";
  const resumeUrl = sanitizeExpressionString(data.resume_url) ?? "/api/resume";
  const n8nResumeUrl = sanitizeExpressionString(data.n8n_resume_url) ?? "";
  const drafts = normalizeDrafts(data.drafts);

  if (!runId) {
    throw new Error("Generate response is missing run_id.");
  }
  if (!resumeUrl) {
    throw new Error("Generate response is missing resume_url.");
  }
  if (!n8nResumeUrl) {
    throw new Error("Generate response is missing n8n_resume_url.");
  }

  return {
    run_id: runId,
    resume_url: resumeUrl,
    n8n_resume_url: n8nResumeUrl,
    drafts,
  };
}

export function generateDrafts(
  body: GenerateRequest
): Promise<GenerateResponse> {
  return request<unknown>("/api/generate", body).then(normalizeGenerateResponse);
}

export function selectDraft(
  resumeUrl: string,
  body: SelectDraftRequest
): Promise<ResumeResponse> {
  return request<unknown>(resumeUrl, body).then(normalizeResumeResponse);
}

export function publishContent(
  body: PublishRequest
): Promise<PublishResponse> {
  return request<PublishResponse>("/api/publish", body);
}

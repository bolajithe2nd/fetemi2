import type { AdaptedContent, Draft } from "@/lib/store";

/** Persisted wizard state stored in `ContentDraft.payload`. */
export type ContentDraftPayload = {
  step: 1 | 2 | 3;
  runId: string | null;
  resumeUrl: string | null;
  n8nResumeUrl: string | null;
  drafts: Draft[];
  selectedDraftId: "A" | "B" | "C" | null;
  adaptedContent: AdaptedContent | null;
};

export function defaultPayload(): ContentDraftPayload {
  return {
    step: 1,
    runId: null,
    resumeUrl: null,
    n8nResumeUrl: null,
    drafts: [],
    selectedDraftId: null,
    adaptedContent: null,
  };
}

export function isContentDraftPayload(v: unknown): v is ContentDraftPayload {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.step === "number" &&
    o.step >= 1 &&
    o.step <= 3 &&
    Array.isArray(o.drafts)
  );
}

/** True once the generate API has run (draft rows exist server-side only after this). */
export function hasGeneratedContent(payload: ContentDraftPayload): boolean {
  return (
    (typeof payload.runId === "string" && payload.runId.length > 0) ||
    payload.drafts.length > 0
  );
}

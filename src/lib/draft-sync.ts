import type { ContentStatus } from "@/generated/prisma/enums";
import { hasGeneratedContent } from "@/lib/draft-payload";
import { useWizardStore } from "@/lib/store";

/** Persist current wizard state to the server `ContentDraft`. */
export async function saveDraftToServer(): Promise<boolean> {
  const {
    buildPayload,
    contentDraftId,
    setContentDraftId,
    setDraftStatus,
  } = useWizardStore.getState();
  const payload = buildPayload();

  try {
    if (!contentDraftId) {
      if (!hasGeneratedContent(payload)) {
        return false;
      }
      const r = await fetch("/api/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload }),
      });
      if (!r.ok) return false;
      const d = (await r.json()) as { id: string; status: ContentStatus };
      setContentDraftId(d.id);
      setDraftStatus(d.status);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.set("draftId", d.id);
        window.history.replaceState({}, "", url.toString());
      }
      return true;
    }

    const r = await fetch(`/api/drafts/${contentDraftId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload }),
    });
    if (!r.ok) return false;
    const d = (await r.json()) as { status: ContentStatus };
    setDraftStatus(d.status);
    return true;
  } catch {
    return false;
  }
}

export async function submitDraftForReview(): Promise<boolean> {
  const { contentDraftId, setDraftStatus } = useWizardStore.getState();
  if (!contentDraftId) return false;
  try {
    const r = await fetch(`/api/drafts/${contentDraftId}/submit`, {
      method: "POST",
    });
    if (!r.ok) return false;
    setDraftStatus("PENDING_REVIEW");
    return true;
  } catch {
    return false;
  }
}

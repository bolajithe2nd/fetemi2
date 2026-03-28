"use client";

import { create } from "zustand";
import type { ContentDraftPayload } from "@/lib/draft-payload";
import { isContentDraftPayload } from "@/lib/draft-payload";
import type { ContentStatus } from "@/generated/prisma/enums";

export type Draft = {
  id: "A" | "B" | "C";
  angle: string;
  title: string;
  excerpt: string;
  /** Full article when returned by generation; expanded view prefers this over excerpt. */
  body?: string;
  seo_meta: string;
  /** URL slug from generator (optional). */
  slug?: string;
  focus_keyword?: string;
  secondary_keywords?: string[];
  h2_headings?: string[];
};

export type LinkedInContent = {
  body: string;
  hashtags: string[];
};

export type EmailContent = {
  subject: string;
  preview_text: string;
  body: string;
  /** Recipient addresses sent to automation as `recipients`. */
  recipients: string[];
};

export type AdaptedContent = {
  linkedin: LinkedInContent;
  email: EmailContent;
};

function normalizeAdaptedContent(content: AdaptedContent): AdaptedContent {
  const raw = content.email.recipients;
  const recipients = Array.isArray(raw)
    ? raw
        .filter((r): r is string => typeof r === "string")
        .map((r) => r.trim())
        .filter(Boolean)
    : [];
  return {
    ...content,
    email: { ...content.email, recipients },
  };
}

interface WizardState {
  contentDraftId: string | null;
  /** Server workflow status for gating publish. */
  draftStatus: ContentStatus | null;
  step: 1 | 2 | 3;
  runId: string | null;
  resumeUrl: string | null;
  n8nResumeUrl: string | null;
  drafts: Draft[];
  selectedDraftId: "A" | "B" | "C" | null;
  adaptedContent: AdaptedContent | null;
  error: string | null;

  setContentDraftId: (id: string | null) => void;
  setDraftStatus: (status: ContentStatus | null) => void;
  hydrateFromPayload: (payload: ContentDraftPayload) => void;
  hydrateFromServerDraft: (draft: {
    id: string;
    status: ContentStatus;
    payload: unknown;
  }) => void;
  buildPayload: () => ContentDraftPayload;
  setStep: (step: 1 | 2 | 3) => void;
  setGenerateResult: (data: {
    run_id: string;
    resume_url: string;
    n8n_resume_url: string;
    drafts: Draft[];
  }) => void;
  setSelectedDraftId: (id: "A" | "B" | "C") => void;
  setAdaptedContent: (content: AdaptedContent) => void;
  updateAdaptedLinkedin: (linkedin: Partial<LinkedInContent>) => void;
  updateAdaptedEmail: (email: Partial<EmailContent>) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useWizardStore = create<WizardState>((set, get) => ({
  contentDraftId: null,
  draftStatus: null,
  step: 1,
  runId: null,
  resumeUrl: null,
  n8nResumeUrl: null,
  drafts: [],
  selectedDraftId: null,
  adaptedContent: null,
  error: null,

  setContentDraftId: (contentDraftId) => set({ contentDraftId }),

  setDraftStatus: (draftStatus) => set({ draftStatus }),

  hydrateFromPayload: (payload) =>
    set({
      step: payload.step,
      runId: payload.runId,
      resumeUrl: payload.resumeUrl,
      n8nResumeUrl: payload.n8nResumeUrl,
      drafts: payload.drafts,
      selectedDraftId: payload.selectedDraftId,
      adaptedContent: payload.adaptedContent
        ? normalizeAdaptedContent(payload.adaptedContent)
        : null,
      error: null,
    }),

  hydrateFromServerDraft: (draft) => {
    if (!isContentDraftPayload(draft.payload)) {
      set({
        contentDraftId: draft.id,
        draftStatus: draft.status,
        step: 1,
        runId: null,
        resumeUrl: null,
        n8nResumeUrl: null,
        drafts: [],
        selectedDraftId: null,
        adaptedContent: null,
        error: null,
      });
      return;
    }
    const payload = draft.payload;
    set({
      contentDraftId: draft.id,
      draftStatus: draft.status,
      step: payload.step,
      runId: payload.runId,
      resumeUrl: payload.resumeUrl,
      n8nResumeUrl: payload.n8nResumeUrl,
      drafts: payload.drafts,
      selectedDraftId: payload.selectedDraftId,
      adaptedContent: payload.adaptedContent
        ? normalizeAdaptedContent(payload.adaptedContent)
        : null,
      error: null,
    });
  },

  buildPayload: () => {
    const s = get();
    return {
      step: s.step,
      runId: s.runId,
      resumeUrl: s.resumeUrl,
      n8nResumeUrl: s.n8nResumeUrl,
      drafts: s.drafts,
      selectedDraftId: s.selectedDraftId,
      adaptedContent: s.adaptedContent,
    };
  },

  setStep: (step) => set({ step, error: null }),

  setGenerateResult: (data) =>
    set({
      runId: data.run_id,
      resumeUrl: data.resume_url,
      n8nResumeUrl: data.n8n_resume_url,
      drafts: Array.isArray(data.drafts) ? data.drafts : [],
      step: 2,
      error: null,
    }),

  setSelectedDraftId: (id) => set({ selectedDraftId: id }),

  setAdaptedContent: (content) =>
    set({
      adaptedContent: normalizeAdaptedContent(content),
      step: 3,
      error: null,
    }),

  updateAdaptedLinkedin: (linkedin) =>
    set((state) => {
      if (!state.adaptedContent) return {};
      return {
        adaptedContent: {
          ...state.adaptedContent,
          linkedin: { ...state.adaptedContent.linkedin, ...linkedin },
        },
      };
    }),

  updateAdaptedEmail: (email) =>
    set((state) => {
      if (!state.adaptedContent) return {};
      const prev = state.adaptedContent.email;
      const merged = { ...prev, ...email };
      if (!Array.isArray(merged.recipients)) {
        merged.recipients = prev.recipients ?? [];
      }
      return {
        adaptedContent: {
          ...state.adaptedContent,
          email: merged,
        },
      };
    }),

  setError: (error) => set({ error }),

  reset: () =>
    set({
      contentDraftId: null,
      draftStatus: null,
      step: 1,
      runId: null,
      resumeUrl: null,
      n8nResumeUrl: null,
      drafts: [],
      selectedDraftId: null,
      adaptedContent: null,
      error: null,
    }),
}));

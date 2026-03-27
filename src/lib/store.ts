"use client";

import { create } from "zustand";

export type Draft = {
  id: "A" | "B" | "C";
  angle: string;
  title: string;
  excerpt: string;
  seo_meta: string;
};

export type LinkedInContent = {
  body: string;
  hashtags: string[];
};

export type EmailContent = {
  subject: string;
  preview_text: string;
  body: string;
};

export type AdaptedContent = {
  linkedin: LinkedInContent;
  email: EmailContent;
};

interface WizardState {
  step: 1 | 2 | 3;
  runId: string | null;
  resumeUrl: string | null;
  n8nResumeUrl: string | null;
  drafts: Draft[];
  selectedDraftId: "A" | "B" | "C" | null;
  adaptedContent: AdaptedContent | null;
  error: string | null;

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

export const useWizardStore = create<WizardState>((set) => ({
  step: 1,
  runId: null,
  resumeUrl: null,
  n8nResumeUrl: null,
  drafts: [],
  selectedDraftId: null,
  adaptedContent: null,
  error: null,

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
    set({ adaptedContent: content, step: 3, error: null }),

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
      return {
        adaptedContent: {
          ...state.adaptedContent,
          email: { ...state.adaptedContent.email, ...email },
        },
      };
    }),

  setError: (error) => set({ error }),

  reset: () =>
    set({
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

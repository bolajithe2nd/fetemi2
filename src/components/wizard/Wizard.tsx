"use client";

import dynamic from "next/dynamic";
import { useWizardStore } from "@/lib/store";
import { saveDraftToServer, submitDraftForReview } from "@/lib/draft-sync";
import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { InputStep } from "./InputStep";
import { ReviewStep } from "./ReviewStep";
import { PublishStep } from "./PublishStep";

const StepIndicator = dynamic(
  () => import("./StepIndicator").then((m) => m.StepIndicator),
  { ssr: false },
);

export function Wizard() {
  const step = useWizardStore((s) => s.step);
  const draftStatus = useWizardStore((s) => s.draftStatus);

  const onSave = useCallback(async () => {
    const { contentDraftId, runId, drafts } = useWizardStore.getState();
    const hasGen =
      Boolean(runId) ||
      (Array.isArray(drafts) && drafts.length > 0);
    if (!contentDraftId && !hasGen) {
      toast.error(
        "Generate content first — a draft is only created after generation.",
      );
      return;
    }
    const ok = await saveDraftToServer();
    toast[ok ? "success" : "error"](
      ok ? "Draft saved." : "Could not save draft.",
    );
  }, []);

  const onSubmitReview = useCallback(async () => {
    const ok = await submitDraftForReview();
    toast[ok ? "success" : "error"](
      ok
        ? "Submitted for review."
        : "Could not submit — check draft state.",
    );
  }, []);

  const canSubmitForReview =
    draftStatus === "DRAFT" || draftStatus === "REJECTED";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">
                F
              </div>
              <div>
                <h1 className="text-base font-semibold leading-none">
                  ContentFlow
                </h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Fetemi · Content Creation &amp; Publishing
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {draftStatus ? (
                <Badge variant="outline" className="font-normal">
                  {draftStatus.replace("_", " ")}
                </Badge>
              ) : null}
              <Button type="button" variant="secondary" size="sm" onClick={onSave}>
                Save draft
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!canSubmitForReview}
                onClick={() => void onSubmitReview()}
              >
                Submit for review
              </Button>
            </div>
          </div>
          <StepIndicator />
        </div>
      </header>

      <main className="flex-1 px-4 py-8 sm:px-6">
        {step === 1 && <InputStep />}
        {step === 2 && <ReviewStep />}
        {step === 3 && <PublishStep />}
      </main>

      <footer className="border-t py-4 text-center text-xs text-muted-foreground">
        Fetemi · ContentFlow · Internal tool · &copy;{" "}
        {new Date().getFullYear()}
      </footer>
    </div>
  );
}

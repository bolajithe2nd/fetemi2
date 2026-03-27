"use client";

import { useState } from "react";
import { useWizardStore, type Draft } from "@/lib/store";
import { selectDraft } from "@/lib/api";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, CheckCircle2, FileText, ArrowRight } from "lucide-react";

function DraftCard({
  draft,
  isSelected,
  onSelect,
  disabled,
}: {
  draft: Draft;
  isSelected: boolean;
  onSelect: () => void;
  disabled: boolean;
}) {
  return (
    <Card
      className={`relative h-full cursor-pointer transition-all duration-300 hover:shadow-lg ${
        isSelected
          ? "ring-2 ring-primary shadow-lg border-primary/50"
          : "hover:border-primary/30"
      }`}
      onClick={onSelect}
    >
      {isSelected && (
        <div className="absolute top-3 right-3 z-10">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>
      )}

      <CardHeader className="space-y-3 pb-2">
        <div className="flex items-start justify-between gap-2">
          <Badge variant="secondary" className="shrink-0">
            {draft.angle}
          </Badge>
          <span className="text-xs font-medium text-muted-foreground">
            Draft {draft.id}
          </span>
        </div>
        <h3 className="min-h-14 text-lg font-semibold leading-snug tracking-tight">
          {draft.title}
        </h3>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4 pt-0">
        <p className="text-sm leading-relaxed text-muted-foreground [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:9] overflow-hidden">
          {draft.excerpt}
        </p>
        <blockquote className="mt-auto border-l-2 border-muted pl-4 text-xs italic text-muted-foreground/70 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] overflow-hidden">
          SEO: {draft.seo_meta}
        </blockquote>
      </CardContent>

      <CardFooter className="pt-2">
        <Button
          variant={isSelected ? "default" : "outline"}
          className="w-full transition-all"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          disabled={disabled}
        >
          {isSelected ? (
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Selected
            </span>
          ) : (
            "Select this draft"
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}

export function ReviewStep() {
  const {
    drafts,
    selectedDraftId,
    resumeUrl,
    n8nResumeUrl,
    error,
    setSelectedDraftId,
    setAdaptedContent,
    setError,
  } = useWizardStore();
  const [loading, setLoading] = useState(false);
  const canContinue = !!(selectedDraftId && resumeUrl && n8nResumeUrl);

  const handleContinue = async () => {
    if (!selectedDraftId) {
      setError("Please select a draft before continuing.");
      return;
    }
    if (!resumeUrl || !n8nResumeUrl) {
      setError(
        "Resume URL is missing from the generation step. Please regenerate drafts and try again.",
      );
      return;
    }

    const selectedDraft = drafts.find((draft) => draft.id === selectedDraftId);
    if (!selectedDraft) {
      setError(
        "Selected draft could not be found. Please select a draft again.",
      );
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await selectDraft(resumeUrl, {
        selected_draft_id: selectedDraft.id,
        selected_draft: {
          title: selectedDraft.title,
          excerpt: selectedDraft.excerpt,
          angle: selectedDraft.angle,
        },
        // n8n_resume_url: n8nResumeUrl,
        n8n_resume_url:
          "https://cohort2pod1.app.n8n.cloud/webhook/95825c33-1b18-4149-a25a-3afc5ab33348",
        // "https://cohort2pod2.app.n8n.cloud/webhook/95825c33-1b18-4149-a25a-3afc5ab33348",
      });
      setAdaptedContent(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to process the selected draft. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
          <FileText className="h-7 w-7 text-primary" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">
          Review Your Drafts
        </h2>
        <p className="text-muted-foreground">
          We generated 3 unique angles. Pick the one that best fits your goals.
        </p>
      </div>

      {/* Error */}
      {error && (
        <Alert
          variant="destructive"
          className="animate-in fade-in duration-300"
        >
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Draft Cards */}
      <div className="grid items-stretch gap-6 md:grid-cols-3">
        {drafts.map((draft) => (
          <DraftCard
            key={draft.id}
            draft={draft}
            isSelected={selectedDraftId === draft.id}
            onSelect={() => setSelectedDraftId(draft.id)}
            disabled={loading}
          />
        ))}
      </div>

      {/* Continue Button */}
      <div
        className={`sticky bottom-6 z-20 transition-all duration-300 ${
          selectedDraftId
            ? "opacity-100 translate-y-0"
            : "opacity-0 translate-y-4 pointer-events-none"
        }`}
      >
        <Button
          onClick={handleContinue}
          disabled={loading || !canContinue}
          className="h-11 w-full text-base font-semibold"
          size="lg"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Adapting content for channels…
            </span>
          ) : (
            <span className="flex items-center gap-2">
              Continue with selected draft
              <ArrowRight className="h-4 w-4" />
            </span>
          )}
        </Button>
      </div>
    </div>
  );
}

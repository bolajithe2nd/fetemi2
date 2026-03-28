"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type RefObject,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useWizardStore, type Draft } from "@/lib/store";
import { selectDraft } from "@/lib/api";
import { saveDraftToServer } from "@/lib/draft-sync";
import { useOutsideClick } from "@/hooks/use-outside-click";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { AlertCircle, BookOpen, FileText, ArrowRight, X } from "lucide-react";
import { ArticleMarkdown } from "./ArticleMarkdown";

/** Expanded view always prefers `body` when the API sends it; otherwise excerpt only. */
function expandedArticleContent(draft: Draft): {
  text: string;
  isFullBody: boolean;
} {
  const body = draft.body?.trim();
  if (body && body.length > 0) {
    return { text: body, isFullBody: true };
  }
  return { text: draft.excerpt.trim(), isFullBody: false };
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** ~200 wpm typical blog “min read” */
function estimateReadMinutes(text: string): number {
  return Math.max(1, Math.round(countWords(text) / 200));
}

function DraftStructurePanel({ draft }: { draft: Draft }) {
  const focus = draft.focus_keyword?.trim();
  const secondary = draft.secondary_keywords ?? [];
  const h2 = draft.h2_headings ?? [];
  if (!focus && secondary.length === 0 && h2.length === 0) {
    return null;
  }

  return (
    <div className="mb-8 rounded-xl border border-border/80 bg-muted/25 px-4 py-5 sm:px-5">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        SEO &amp; structure
      </p>
      <dl className="space-y-4 text-sm">
        {focus ? (
          <div>
            <dt className="text-xs font-medium text-muted-foreground">
              Focus keyword
            </dt>
            <dd className="mt-1.5">
              <Badge variant="outline" className="font-normal">
                {focus}
              </Badge>
            </dd>
          </div>
        ) : null}
        {secondary.length > 0 ? (
          <div>
            <dt className="text-xs font-medium text-muted-foreground">
              Secondary keywords
            </dt>
            <dd className="mt-2 flex flex-wrap gap-2">
              {secondary.map((kw) => (
                <Badge key={kw} variant="secondary" className="font-normal">
                  {kw}
                </Badge>
              ))}
            </dd>
          </div>
        ) : null}
        {h2.length > 0 ? (
          <div>
            <dt className="text-xs font-medium text-muted-foreground">
              Section outline (H2)
            </dt>
            <dd className="mt-2">
              <ol className="list-decimal space-y-1.5 pl-5 text-foreground/90 marker:text-muted-foreground">
                {h2.map((heading, i) => (
                  <li key={`${i}-${heading}`} className="pl-1 leading-relaxed">
                    {heading}
                  </li>
                ))}
              </ol>
            </dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}

function ExpandedDraftOverlay({
  draft,
  layoutSuffix,
  panelRef,
  onClose,
  loading,
  onContinue,
}: {
  draft: Draft;
  layoutSuffix: string;
  panelRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  loading: boolean;
  onContinue: () => void;
}) {
  const { text: articleText, isFullBody } = expandedArticleContent(draft);
  const words = countWords(articleText);
  const readMins = estimateReadMinutes(articleText);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [readProgress, setReadProgress] = useState(0);

  const handleArticleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setReadProgress(max <= 0 ? 1 : Math.min(1, el.scrollTop / max));
  }, []);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-3 sm:p-6">
      <motion.div
        layoutId={`card-${draft.id}-${layoutSuffix}`}
        ref={panelRef}
        className="relative flex max-h-[min(94vh,960px)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl ring-1 ring-border/60 xl:max-w-5xl"
      >
        {/* Reading progress (Medium-style) */}
        <div
          className="pointer-events-none h-1 w-full shrink-0 bg-muted/80"
          aria-hidden
        >
          <div
            className="h-full bg-primary transition-[width] duration-150 ease-out"
            style={{ width: `${readProgress * 100}%` }}
          />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-5 z-10 flex h-10 w-10 items-center justify-center rounded-full border bg-background/95 text-foreground shadow-sm backdrop-blur-sm transition hover:bg-muted sm:right-4 sm:top-6"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="shrink-0 border-b border-border/80 bg-muted/20 px-6 pb-6 pt-11 sm:px-10 sm:pb-8 sm:pt-14">
            <motion.div
              layoutId={`meta-${draft.id}-${layoutSuffix}`}
              className="flex items-start justify-between gap-2"
            >
              <Badge variant="secondary" className="shrink-0">
                {draft.angle}
              </Badge>
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Draft {draft.id}
              </span>
            </motion.div>
            <motion.h3
              layoutId={`title-${draft.id}-${layoutSuffix}`}
              className="mt-4 max-w-4xl font-serif text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl sm:leading-[1.15]"
            >
              {draft.title}
            </motion.h3>
            {draft.slug?.trim() ? (
              <p className="mt-2 font-mono text-xs text-muted-foreground break-all">
                /{draft.slug.trim().replace(/^\/+/, "")}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2.5 py-0.5 font-medium",
                  isFullBody
                    ? "border-primary/30 bg-primary/5 text-foreground"
                    : "border-amber-500/30 bg-amber-500/5 text-amber-900 dark:text-amber-100/90",
                )}
              >
                {isFullBody ? "Full article" : "Excerpt only"}
              </span>
              <span className="flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 opacity-70" aria-hidden />
                {readMins} min read
              </span>
              <span className="text-muted-foreground/80">{words.toLocaleString()} words</span>
            </div>
          </div>

          <div
            ref={scrollRef}
            onScroll={handleArticleScroll}
            className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]"
          >
            <article className="mx-auto max-w-prose px-6 py-8 sm:px-12 sm:py-10">
              {!isFullBody && (
                <Alert className="mb-8 border-amber-500/40 bg-amber-500/5 text-foreground">
                  <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <AlertDescription className="text-sm leading-snug">
                    This draft has no <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">body</code>{" "}
                    field from automation yet—you’re seeing the{" "}
                    <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">excerpt</code>{" "}
                    only. Return a full <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">body</code>{" "}
                    from your generator to read the complete article here.
                  </AlertDescription>
                </Alert>
              )}

              <DraftStructurePanel draft={draft} />

              <div className="border-b border-border/60 pb-8">
                <ArticleMarkdown>{articleText}</ArticleMarkdown>
              </div>

              <motion.blockquote
                layoutId={`seo-${draft.id}-${layoutSuffix}`}
                className="mt-10 border-l-2 border-primary/25 pl-5 text-sm leading-relaxed text-muted-foreground"
              >
                <span className="font-medium not-italic text-foreground">
                  SEO:{" "}
                </span>
                {draft.seo_meta}
              </motion.blockquote>
            </article>
          </div>

          <div className="shrink-0 border-t bg-background/95 p-4 backdrop-blur-sm sm:px-8">
            <Button
              type="button"
              className="h-11 w-full text-base font-semibold"
              size="lg"
              disabled={loading}
              onClick={onContinue}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Adapting content for channels…
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  Continue with this draft
                  <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function DraftCardCollapsed({
  draft,
  layoutSuffix,
  onExpand,
  disabled,
}: {
  draft: Draft;
  layoutSuffix: string;
  onExpand: () => void;
  disabled: boolean;
}) {
  return (
    <motion.div
      layoutId={`card-${draft.id}-${layoutSuffix}`}
      className="h-full"
      onClick={() => {
        if (!disabled) onExpand();
      }}
    >
      <Card
        className={`relative h-full cursor-pointer transition-all duration-300 hover:shadow-lg hover:border-primary/30`}
      >
        <CardHeader className="space-y-3 pb-2">
          <motion.div
            layoutId={`meta-${draft.id}-${layoutSuffix}`}
            className="flex items-start justify-between gap-2"
          >
            <Badge variant="secondary" className="shrink-0">
              {draft.angle}
            </Badge>
            <span className="text-xs font-medium text-muted-foreground">
              Draft {draft.id}
            </span>
          </motion.div>
          <motion.h3
            layoutId={`title-${draft.id}-${layoutSuffix}`}
            className="min-h-14 text-lg font-semibold leading-snug tracking-tight text-foreground"
          >
            {draft.title}
          </motion.h3>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col gap-4 pt-0">
          <motion.p
            layoutId={`excerpt-${draft.id}-${layoutSuffix}`}
            className="text-sm leading-relaxed text-muted-foreground [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:9] overflow-hidden"
          >
            {draft.excerpt}
          </motion.p>
          <motion.blockquote
            layoutId={`seo-${draft.id}-${layoutSuffix}`}
            className="mt-auto border-l-2 border-muted pl-4 text-xs italic text-muted-foreground/70 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] overflow-hidden"
          >
            SEO: {draft.seo_meta}
          </motion.blockquote>
        </CardContent>

        <CardFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            className="w-full transition-all pointer-events-none"
            disabled={disabled}
            tabIndex={-1}
            aria-hidden
          >
            View full draft
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

export function ReviewStep() {
  const layoutSuffix = useId();
  const expandedPanelRef = useRef<HTMLDivElement>(null);
  const [expandedDraft, setExpandedDraft] = useState<Draft | null>(null);

  const {
    drafts,
    resumeUrl,
    n8nResumeUrl,
    error,
    setSelectedDraftId,
    setAdaptedContent,
    setError,
  } = useWizardStore();
  const [loading, setLoading] = useState(false);

  const closeExpanded = useCallback(() => {
    setExpandedDraft(null);
  }, []);

  useOutsideClick(expandedPanelRef, closeExpanded);

  useEffect(() => {
    if (!expandedDraft) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setExpandedDraft(null);
      }
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [expandedDraft]);

  const continueWithDraft = async (draft: Draft) => {
    if (!resumeUrl || !n8nResumeUrl) {
      setError(
        "Resume URL is missing from the generation step. Please regenerate drafts and try again.",
      );
      return;
    }

    setLoading(true);
    setError(null);
    setSelectedDraftId(draft.id);

    const toastId = toast.loading("Adapting content for LinkedIn and email…");

    try {
      const data = await selectDraft(resumeUrl, {
        selected_draft_id: draft.id,
        selected_draft: {
          title: draft.title,
          excerpt: draft.excerpt,
          angle: draft.angle,
        },
        n8n_resume_url:
          "https://cohort2pod2.app.n8n.cloud/webhook/95825c33-1b18-4149-a25a-3afc5ab33348",
      });
      setAdaptedContent(data);
      const saved = await saveDraftToServer();
      toast.success("Content ready — review and publish when you’re set.", {
        id: toastId,
      });
      if (!saved) {
        toast.warning("Could not sync draft — use Save in the header.");
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to process the selected draft. Please try again.";
      setError(msg);
      toast.error(msg, { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <AnimatePresence>
        {expandedDraft && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/20"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {expandedDraft ? (
          <ExpandedDraftOverlay
            key={expandedDraft.id}
            draft={expandedDraft}
            layoutSuffix={layoutSuffix}
            panelRef={expandedPanelRef}
            onClose={closeExpanded}
            loading={loading}
            onContinue={() => continueWithDraft(expandedDraft)}
          />
        ) : null}
      </AnimatePresence>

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
          <DraftCardCollapsed
            key={draft.id}
            draft={draft}
            layoutSuffix={layoutSuffix}
            onExpand={() => setExpandedDraft(draft)}
            disabled={loading}
          />
        ))}
      </div>

      <p className="text-center text-sm text-muted-foreground">
        Click a draft to read the full version and continue.
      </p>
    </div>
  );
}

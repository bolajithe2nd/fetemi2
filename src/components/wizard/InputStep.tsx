"use client";

import { useState } from "react";
import { useWizardStore } from "@/lib/store";
import { generateDrafts } from "@/lib/api";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { AlertCircle, Sparkles, Link, Lightbulb } from "lucide-react";
import {
  containsHttpUrl,
  isStandaloneUrl,
  isValidReferenceUrl,
} from "@/lib/content-input-validation";
import { saveDraftToServer } from "@/lib/draft-sync";

export function InputStep() {
  const [mode, setMode] = useState<"idea" | "url">("idea");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const { error, setError, setGenerateResult } = useWizardStore();

  const handleSubmit = async () => {
    const trimmed = content.trim();

    if (!trimmed) {
      setError(
        mode === "idea"
          ? "Please enter your content idea."
          : "Please enter a valid URL.",
      );
      return;
    }

    if (mode === "idea") {
      if (containsHttpUrl(trimmed)) {
        setError(
          "Don’t include links in your idea. Use the URL tab to paste a reference article.",
        );
        return;
      }
      if (isStandaloneUrl(trimmed)) {
        setError(
          "That looks like a URL. Switch to the URL tab to use a link, or describe your idea in words.",
        );
        return;
      }
    }

    if (mode === "url" && !isValidReferenceUrl(trimmed)) {
      setError(
        "Enter a valid web address (e.g. https://example.com/article or example.com).",
      );
      return;
    }

    setLoading(true);
    setError(null);

    const toastId = toast.loading("Generating your drafts…");

    try {
      const data = await generateDrafts({
        type: mode,
        content: trimmed,
      });
      setGenerateResult(data);
      const saved = await saveDraftToServer();
      toast.success("Drafts are ready — pick one to continue.", { id: toastId });
      if (!saved) {
        toast.warning("Could not sync draft — use Save in the header.");
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.";
      setError(msg);
      toast.error(msg, { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
          <Sparkles className="h-7 w-7 text-primary" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">
          Create Your Content
        </h2>
        <p className="text-muted-foreground">
          Start with an idea or a reference article — we&apos;ll generate three
          article drafts for you.
        </p>
      </div>

      {/* Toggle + Input */}
      <Tabs
        value={mode}
        onValueChange={(v) => {
          setMode(v as "idea" | "url");
          setContent("");
          setError(null);
        }}
        className="w-full"
      >
        <TabsList className="grid h-11 w-full grid-cols-2 p-1 sm:h-12">
          <TabsTrigger value="idea" className="gap-2 text-sm sm:text-base">
            <Lightbulb className="h-4 w-4" />
            Idea
          </TabsTrigger>
          <TabsTrigger value="url" className="gap-2 text-sm sm:text-base">
            <Link className="h-4 w-4" />
            URL
          </TabsTrigger>
        </TabsList>

        <TabsContent value="idea" className="mt-6 space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="idea-input"
              className="text-sm font-medium text-foreground"
            >
              Your Content Idea
            </label>
            <Textarea
              id="idea-input"
              placeholder="e.g. A blog post about how AI is transforming content marketing for small businesses…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={6}
              className="resize-none text-base transition-shadow focus:shadow-md"
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              Be as detailed as you like — more context means better drafts.
              Don&apos;t paste links here; use the URL tab for a reference article.
            </p>
          </div>
        </TabsContent>

        <TabsContent value="url" className="mt-6 space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="url-input"
              className="text-sm font-medium text-foreground"
            >
              Reference Article URL
            </label>
            <Input
              id="url-input"
              type="url"
              placeholder="https://example.com/article-to-reference"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="text-base transition-shadow focus:shadow-md"
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              Paste only a web address (https://… or a domain). Ideas belong in the
              Idea tab.
            </p>
          </div>
        </TabsContent>
      </Tabs>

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

      {/* Submit */}
      <Button
        onClick={handleSubmit}
        disabled={loading || !content.trim()}
        className="w-full font-semibold transition-all h-11 sm:h-12 rounded-xl"
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Generating your drafts…
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            Generate Drafts
          </span>
        )}
      </Button>
    </div>
  );
}

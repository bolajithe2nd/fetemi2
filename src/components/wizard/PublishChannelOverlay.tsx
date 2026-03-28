"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";
import { useSession } from "next-auth/react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useOutsideClick } from "@/hooks/use-outside-click";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LinkedInIcon } from "@/components/icons/LinkedInIcon";
import { BookmarkPlus, Mail, X } from "lucide-react";
import type { AdaptedContent } from "@/lib/store";
import {
  appendRecipientToDraft,
  parseRecipientList,
} from "@/lib/email-recipients";

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function parseHashtagList(raw: string): string[] {
  return raw
    .split(/[,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

type Props = {
  channel: "linkedin" | "email" | null;
  panelRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  adaptedContent: AdaptedContent;
  disabled: boolean;
  updateLinkedin: (p: Partial<AdaptedContent["linkedin"]>) => void;
  updateEmail: (p: Partial<AdaptedContent["email"]>) => void;
};

export function PublishChannelBackdrop({ open }: { open: boolean }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 bg-black/20"
        />
      )}
    </AnimatePresence>
  );
}

export function PublishChannelOverlay({
  channel,
  panelRef,
  onClose,
  adaptedContent,
  disabled,
  updateLinkedin,
  updateEmail,
}: Props) {
  const { status } = useSession();
  /** Raw string so commas/spaces while typing aren’t stripped by parse on every keystroke. */
  const [recipientsDraft, setRecipientsDraft] = useState("");
  const [savedEmails, setSavedEmails] = useState<string[]>([]);

  const dismiss = useCallback(() => {
    if (channel === "email") {
      updateEmail({ recipients: parseRecipientList(recipientsDraft) });
    }
    onClose();
  }, [channel, recipientsDraft, updateEmail, onClose]);

  useOutsideClick(panelRef, dismiss);

  useEffect(() => {
    if (channel === "email") {
      setRecipientsDraft(adaptedContent.email.recipients.join(", "));
    }
  }, [channel]);

  useEffect(() => {
    if (channel !== "email" || status !== "authenticated") return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/saved-recipients");
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { emails?: string[] };
        if (cancelled || !Array.isArray(data.emails)) return;
        setSavedEmails(data.emails);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [channel, status]);

  const saveCurrentToAddressBook = useCallback(async () => {
    const list = parseRecipientList(recipientsDraft);
    if (list.length === 0) {
      toast.error("Add at least one recipient first.");
      return;
    }
    try {
      const res = await fetch("/api/saved-recipients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ merge: list }),
      });
      if (!res.ok) {
        toast.error("Could not save addresses.");
        return;
      }
      const data = (await res.json()) as { emails?: string[] };
      if (Array.isArray(data.emails)) setSavedEmails(data.emails);
      toast.success("Saved to your address book.");
    } catch {
      toast.error("Could not save addresses.");
    }
  }, [recipientsDraft]);

  const removeSavedAddress = useCallback(async (address: string) => {
    try {
      const res = await fetch(
        `/api/saved-recipients?email=${encodeURIComponent(address)}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        toast.error("Could not remove address.");
        return;
      }
      const data = (await res.json()) as { emails?: string[] };
      if (Array.isArray(data.emails)) setSavedEmails(data.emails);
    } catch {
      toast.error("Could not remove address.");
    }
  }, []);

  useEffect(() => {
    if (!channel) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        dismiss();
      }
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [channel, dismiss]);

  const linkedinWords = countWords(adaptedContent.linkedin.body);
  const emailWords = countWords(adaptedContent.email.body);

  const commitRecipientsToStore = useCallback(() => {
    updateEmail({ recipients: parseRecipientList(recipientsDraft) });
  }, [recipientsDraft, updateEmail]);

  return (
    <AnimatePresence>
      {channel ? (
        <div className="fixed inset-0 z-50 grid place-items-center p-3 sm:p-6">
          <motion.div
            key={channel}
            ref={panelRef}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative flex max-h-[min(94vh,920px)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl ring-1 ring-border/60"
          >
            <button
              type="button"
              onClick={dismiss}
              className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border bg-background/95 text-foreground shadow-sm backdrop-blur-sm transition hover:bg-muted sm:right-4 sm:top-4"
              aria-label="Close editor"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-b border-border/80 bg-muted/15 px-6 pb-4 pt-12 sm:px-8 sm:pt-14">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-xl",
                    channel === "linkedin"
                      ? "bg-[#0A66C2]/10 text-[#0A66C2]"
                      : "bg-purple-500/10 text-purple-600",
                  )}
                >
                  {channel === "linkedin" ? (
                    <LinkedInIcon className="h-6 w-6" />
                  ) : (
                    <Mail className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h2 className="text-lg font-semibold leading-tight sm:text-xl">
                    {channel === "linkedin"
                      ? "Edit LinkedIn post"
                      : "Edit email newsletter"}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Plain text — changes save to this step until you publish.
                  </p>
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
              {channel === "linkedin" ? (
                <div className="space-y-6 px-6 py-6 sm:px-8">
                  <div className="overflow-hidden rounded-xl border border-border/80 bg-muted/20 shadow-inner">
                    <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/40 px-3 py-2 font-mono text-xs text-muted-foreground">
                      <span>post-body.txt</span>
                      <span>{linkedinWords.toLocaleString()} words</span>
                    </div>
                    <Textarea
                      value={adaptedContent.linkedin.body}
                      onChange={(e) =>
                        updateLinkedin({ body: e.target.value })
                      }
                      disabled={disabled}
                      className="min-h-[min(50vh,420px)] resize-y rounded-none border-0 bg-background/80 px-4 py-4 font-mono text-sm leading-relaxed shadow-none focus-visible:ring-0"
                      placeholder="Write your LinkedIn post…"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Hashtags{" "}
                      <span className="font-normal text-muted-foreground">
                        (comma-separated)
                      </span>
                    </label>
                    <Input
                      value={adaptedContent.linkedin.hashtags.join(", ")}
                      onChange={(e) =>
                        updateLinkedin({
                          hashtags: parseHashtagList(e.target.value),
                        })
                      }
                      disabled={disabled}
                      placeholder="#Marketing, #LinkedIn, …"
                      className="bg-background font-mono text-sm"
                    />
                    <div className="flex flex-wrap gap-2 pt-1">
                      {adaptedContent.linkedin.hashtags.map((tag, i) => (
                        <Badge
                          key={`${tag}-${i}`}
                          variant="outline"
                          className="text-xs"
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6 px-6 py-6 sm:px-8">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Subject line</label>
                    <Input
                      value={adaptedContent.email.subject}
                      onChange={(e) =>
                        updateEmail({ subject: e.target.value })
                      }
                      disabled={disabled}
                      className="bg-background text-base font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Preview text</label>
                    <Input
                      value={adaptedContent.email.preview_text}
                      onChange={(e) =>
                        updateEmail({ preview_text: e.target.value })
                      }
                      disabled={disabled}
                      className="bg-background text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Recipients{" "}
                      <span className="font-normal text-muted-foreground">
                        (comma or newline separated)
                      </span>
                    </label>
                    {status === "authenticated" ? (
                      <div className="rounded-lg border border-border/80 bg-muted/20 px-3 py-3 space-y-3">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="text-xs font-medium text-muted-foreground">
                              Saved addresses
                            </p>
                            <p className="text-[0.65rem] text-muted-foreground mt-0.5">
                              Click to add to the list below. Remove saves it
                              from your address book only.
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            className="shrink-0 gap-1.5"
                            disabled={
                              disabled ||
                              parseRecipientList(recipientsDraft).length === 0
                            }
                            onClick={() => void saveCurrentToAddressBook()}
                          >
                            <BookmarkPlus className="h-3.5 w-3.5" />
                            Save current list
                          </Button>
                        </div>
                        {savedEmails.length === 0 ? (
                          <p className="text-xs text-muted-foreground italic">
                            No saved addresses yet — type emails above, then use
                            &quot;Save current list&quot;.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {savedEmails.map((addr) => (
                              <span
                                key={addr}
                                className="inline-flex max-w-full items-center gap-0.5 rounded-full border bg-background/80 pl-2.5 pr-1 py-0.5 text-xs shadow-sm"
                              >
                                <button
                                  type="button"
                                  disabled={disabled}
                                  className="truncate font-mono text-[0.7rem] hover:underline disabled:opacity-50"
                                  onClick={() =>
                                    setRecipientsDraft((d) =>
                                      appendRecipientToDraft(d, addr),
                                    )
                                  }
                                >
                                  {addr}
                                </button>
                                <button
                                  type="button"
                                  disabled={disabled}
                                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
                                  aria-label={`Remove ${addr} from saved`}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    void removeSavedAddress(addr);
                                  }}
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : null}
                    <Textarea
                      value={recipientsDraft}
                      onChange={(e) => setRecipientsDraft(e.target.value)}
                      onBlur={commitRecipientsToStore}
                      disabled={disabled}
                      rows={3}
                      placeholder="email1@example.com, email2@example.com"
                      className="resize-y bg-background font-mono text-sm"
                    />
                    <p className="text-[0.65rem] text-muted-foreground">
                      Separate with commas or newlines. Your list saves when you
                      leave this field or tap Done.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {parseRecipientList(recipientsDraft).map((addr, i) => (
                        <Badge
                          key={`${addr}-${i}`}
                          variant="secondary"
                          className="max-w-full truncate text-xs font-normal"
                        >
                          {addr}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-border/80 bg-muted/20 shadow-inner">
                    <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/40 px-3 py-2 font-mono text-xs text-muted-foreground">
                      <span>email-body.txt</span>
                      <span>{emailWords.toLocaleString()} words</span>
                    </div>
                    <Textarea
                      value={adaptedContent.email.body}
                      onChange={(e) => updateEmail({ body: e.target.value })}
                      disabled={disabled}
                      className="min-h-[min(50vh,420px)] resize-y rounded-none border-0 bg-background/80 px-4 py-4 font-mono text-sm leading-relaxed shadow-none focus-visible:ring-0"
                      placeholder="Write your email body…"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="shrink-0 border-t bg-background/95 p-4 backdrop-blur-sm sm:px-8">
              <Button
                type="button"
                className="h-11 w-full text-base font-semibold"
                size="lg"
                onClick={dismiss}
              >
                Done editing
              </Button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

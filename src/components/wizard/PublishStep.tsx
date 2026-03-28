"use client";

import { useCallback, useRef, useState } from "react";
import { useWizardStore } from "@/lib/store";
import { publishContent } from "@/lib/api";
import {
  PublishChannelBackdrop,
  PublishChannelOverlay,
} from "./PublishChannelOverlay";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { LinkedInIcon } from "@/components/icons/LinkedInIcon";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  Mail,
  CalendarIcon,
  Send,
  Clock,
  CheckCircle2,
  PenLine,
} from "lucide-react";

function truncatePreview(text: string, maxChars: number): string {
  const t = text.trim();
  if (t.length <= maxChars) return t;
  return `${t.slice(0, maxChars).trim()}…`;
}

/** Next full hour from now, as HH:mm (local), for a sensible default when picking a date. */
function defaultScheduleTime(): string {
  const next = new Date();
  next.setMinutes(0, 0, 0);
  next.setHours(next.getHours() + 1);
  return `${String(next.getHours()).padStart(2, "0")}:${String(next.getMinutes()).padStart(2, "0")}`;
}

function formatScheduleSummary(date: Date | undefined, time: string): string | null {
  if (!date || !time) return null;
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  const dt = new Date(date);
  dt.setHours(h, m, 0, 0);
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(dt);
}

type ChannelState = {
  isSchedule: boolean;
  date: Date | undefined;
  time: string;
  publishing: boolean;
  published: boolean;
};

function ChannelCard({
  channel,
  title,
  icon: Icon,
  preview,
  state,
  onOpenEditor,
  onToggleMode,
  onDateChange,
  onTimeChange,
  onPublish,
  publishBlocked = false,
}: {
  channel: "linkedin" | "email";
  title: string;
  icon: React.ElementType;
  preview: React.ReactNode;
  state: ChannelState;
  onOpenEditor: () => void;
  onToggleMode: (checked: boolean) => void;
  onDateChange: (date: Date | undefined) => void;
  onTimeChange: (time: string) => void;
  onPublish: () => void;
  /** When true, primary action stays disabled (e.g. email with no recipients). */
  publishBlocked?: boolean;
}) {
  const canPublish =
    !state.published &&
    !publishBlocked &&
    (state.isSchedule ? !!(state.date && state.time) : true);

  const scheduleReady = !!(state.date && state.time);
  const summary = formatScheduleSummary(state.date, state.time);

  return (
    <Card
      className={`flex h-full flex-col transition-all duration-300 lg:min-h-64 ${
        state.published ? "ring-2 ring-green-500/50 border-green-500/30" : ""
      }`}
    >
      <CardHeader className="space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              channel === "linkedin"
                ? "bg-[#0A66C2]/10 text-[#0A66C2]"
                : "bg-purple-500/10 text-purple-600"
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <CardTitle className="min-w-0 flex-1 text-lg">{title}</CardTitle>
          {state.published && (
            <Badge
              variant="secondary"
              className="shrink-0 bg-green-500/10 text-green-600"
            >
              <CheckCircle2 className="mr-1 h-3 w-3" />
              Done
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenEditor}
            disabled={state.published || state.publishing}
            className="shrink-0 gap-1.5"
          >
            <PenLine className="h-4 w-4" />
            Edit content
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col space-y-4">
        <div className="min-h-20 rounded-lg border border-dashed border-border/80 bg-muted/20 px-3 py-3 text-sm leading-relaxed text-muted-foreground">
          {preview}
        </div>

        <div className="border-t pt-4">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            When to send
          </p>
          <div
            className={cn(
              "flex rounded-lg border border-border/80 bg-muted/30 p-1",
              state.published && "opacity-60",
            )}
            role="group"
            aria-label="Publish timing"
          >
            <button
              type="button"
              disabled={state.published || state.publishing}
              onClick={() => onToggleMode(false)}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-md py-2.5 text-sm font-medium transition-colors",
                !state.isSchedule
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Send className="h-4 w-4 shrink-0 opacity-70" />
              Publish now
            </button>
            <button
              type="button"
              disabled={state.published || state.publishing}
              onClick={() => onToggleMode(true)}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-md py-2.5 text-sm font-medium transition-colors",
                state.isSchedule
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Clock className="h-4 w-4 shrink-0 opacity-70" />
              Schedule
            </button>
          </div>

          {state.isSchedule && (
            <div
              className="mt-4 space-y-4 rounded-xl border border-dashed border-border/90 bg-muted/15 p-4 animate-in fade-in slide-in-from-top-2 duration-300"
              role="region"
              aria-label="Schedule date and time"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Date
                  </span>
                  <Popover>
                    <PopoverTrigger
                      className="inline-flex h-10 w-full items-center justify-start gap-2 rounded-md border border-input bg-background px-3 text-sm shadow-sm hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
                      disabled={state.published || state.publishing}
                    >
                      <CalendarIcon className="h-4 w-4 shrink-0 opacity-70" />
                      <span className="truncate">
                        {state.date
                          ? state.date.toLocaleDateString(undefined, {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "Choose date"}
                      </span>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={state.date}
                        onSelect={onDateChange}
                        disabled={(d) => {
                          const start = new Date();
                          start.setHours(0, 0, 0, 0);
                          return d < start;
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Time
                  </span>
                  <Input
                    type="time"
                    value={state.time}
                    onChange={(e) => onTimeChange(e.target.value)}
                    className="h-10 w-full font-mono text-sm"
                    disabled={state.published || state.publishing}
                  />
                  <p className="text-[0.65rem] leading-tight text-muted-foreground">
                    Uses your device&apos;s local timezone.
                  </p>
                </div>
              </div>

              {scheduleReady && summary ? (
                <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 text-sm">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <p className="font-medium text-foreground">Ready to schedule</p>
                    <p className="text-muted-foreground">{summary}</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-amber-700/90 dark:text-amber-400/90">
                  Pick a date and time to enable scheduling.
                </p>
              )}
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="mt-auto">
        <Button
          onClick={onPublish}
          disabled={!canPublish || state.publishing}
          className="h-11 w-full font-semibold transition-all"
        >
          {state.publishing ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Publishing…
            </span>
          ) : state.published ? (
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Published
            </span>
          ) : state.isSchedule ? (
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Schedule send
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Send className="h-4 w-4" />
              Publish now
            </span>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}

export function PublishStep() {
  const {
    adaptedContent,
    contentDraftId,
    draftStatus,
    error,
    setError,
    updateAdaptedLinkedin,
    updateAdaptedEmail,
  } = useWizardStore();

  const [linkedin, setLinkedin] = useState<ChannelState>({
    isSchedule: false,
    date: undefined,
    time: "",
    publishing: false,
    published: false,
  });

  const [email, setEmail] = useState<ChannelState>({
    isSchedule: false,
    date: undefined,
    time: "",
    publishing: false,
    published: false,
  });

  const [openChannel, setOpenChannel] = useState<"linkedin" | "email" | null>(
    null,
  );
  const overlayPanelRef = useRef<HTMLDivElement>(null);

  const closeOverlay = useCallback(() => {
    setOpenChannel(null);
  }, []);

  if (!adaptedContent) return null;

  const approvalBlocked = draftStatus !== "APPROVED";

  const overlayDisabled =
    openChannel === "linkedin"
      ? linkedin.published || linkedin.publishing
      : openChannel === "email"
        ? email.published || email.publishing
        : false;

  const handlePublish = async (channel: "linkedin" | "email") => {
    const state = channel === "linkedin" ? linkedin : email;
    const setState = channel === "linkedin" ? setLinkedin : setEmail;

    const snapshot = useWizardStore.getState().adaptedContent;
    if (
      channel === "email" &&
      snapshot &&
      snapshot.email.recipients.length === 0
    ) {
      toast.error("Add at least one recipient email in Edit content.");
      return;
    }

    setState((prev) => ({ ...prev, publishing: true }));
    setError(null);

    const loadingMessage =
      state.isSchedule && channel === "linkedin"
        ? "Scheduling LinkedIn post…"
        : state.isSchedule && channel === "email"
          ? "Scheduling email…"
        : channel === "linkedin"
          ? "Publishing to LinkedIn…"
          : "Sending email…";

    const toastId = toast.loading(loadingMessage);

    try {
      let scheduledAt: string | undefined;

      if (state.isSchedule && state.date && state.time) {
        const [hours, minutes] = state.time.split(":").map(Number);
        const dt = new Date(state.date);
        dt.setHours(hours, minutes, 0, 0);
        scheduledAt = dt.toISOString();
      }

      if (!snapshot) throw new Error("No adapted content to publish.");
      if (!contentDraftId) {
        throw new Error("Missing draft. Save your work from Create first.");
      }

      const result = await publishContent({
        draftId: contentDraftId,
        channel,
        action: state.isSchedule ? "schedule" : "now",
        scheduled_at: scheduledAt,
        ...(channel === "linkedin"
          ? { linkedin: snapshot.linkedin }
          : { email: snapshot.email }),
      });

      setState((prev) => ({ ...prev, publishing: false, published: true }));
      toast.success(result.message, { id: toastId });
    } catch (err) {
      setState((prev) => ({ ...prev, publishing: false }));
      const msg =
        err instanceof Error
          ? err.message
          : "Publishing failed. Please try again.";
      setError(msg);
      toast.error(msg, { id: toastId });
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <PublishChannelBackdrop open={openChannel !== null} />
      <PublishChannelOverlay
        channel={openChannel}
        panelRef={overlayPanelRef}
        onClose={closeOverlay}
        adaptedContent={adaptedContent}
        disabled={overlayDisabled}
        updateLinkedin={updateAdaptedLinkedin}
        updateEmail={updateAdaptedEmail}
      />

      {/* Header */}
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
          <Send className="h-7 w-7 text-primary" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">
          Publish Your Content
        </h2>
        <p className="text-muted-foreground">
          Use <strong className="font-medium text-foreground">Edit content</strong>{" "}
          to open the editor, then publish or schedule each channel.
        </p>
        {approvalBlocked ? (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            Publishing is unlocked after an admin approves this content (status:{" "}
            <strong>{draftStatus ?? "unknown"}</strong>). Submit from Create if
            you have not yet.
          </p>
        ) : null}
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

      {/* Channel Cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ChannelCard
          channel="linkedin"
          title="LinkedIn"
          icon={LinkedInIcon}
          state={linkedin}
          publishBlocked={approvalBlocked}
          onOpenEditor={() => setOpenChannel("linkedin")}
          onToggleMode={(checked) =>
            setLinkedin((prev) => ({ ...prev, isSchedule: checked }))
          }
          onDateChange={(date) =>
            setLinkedin((prev) => ({
              ...prev,
              date,
              time:
                date && (!prev.time || prev.time === "")
                  ? defaultScheduleTime()
                  : prev.time,
            }))
          }
          onTimeChange={(time) => setLinkedin((prev) => ({ ...prev, time }))}
          onPublish={() => handlePublish("linkedin")}
          preview={
            <>
              <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground/90">
                Post preview
              </p>
              <p className="mt-2 whitespace-pre-wrap text-foreground/90">
                {truncatePreview(adaptedContent.linkedin.body, 280)}
              </p>
              {adaptedContent.linkedin.hashtags.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {adaptedContent.linkedin.hashtags.slice(0, 6).map((tag, i) => (
                    <Badge
                      key={`${tag}-${i}`}
                      variant="secondary"
                      className="text-[0.65rem] font-normal"
                    >
                      {tag}
                    </Badge>
                  ))}
                  {adaptedContent.linkedin.hashtags.length > 6 ? (
                    <span className="text-xs text-muted-foreground">
                      +{adaptedContent.linkedin.hashtags.length - 6} more
                    </span>
                  ) : null}
                </div>
              ) : null}
            </>
          }
        />

        <ChannelCard
          channel="email"
          title="Email Newsletter"
          icon={Mail}
          state={email}
          publishBlocked={
            approvalBlocked || adaptedContent.email.recipients.length === 0
          }
          onOpenEditor={() => setOpenChannel("email")}
          onToggleMode={(checked) =>
            setEmail((prev) => ({ ...prev, isSchedule: checked }))
          }
          onDateChange={(date) =>
            setEmail((prev) => ({
              ...prev,
              date,
              time:
                date && (!prev.time || prev.time === "")
                  ? defaultScheduleTime()
                  : prev.time,
            }))
          }
          onTimeChange={(time) => setEmail((prev) => ({ ...prev, time }))}
          onPublish={() => handlePublish("email")}
          preview={
            <>
              <p className="line-clamp-2 font-medium text-foreground">
                {adaptedContent.email.subject || "(No subject)"}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {adaptedContent.email.recipients.length === 0 ? (
                  <span className="text-amber-700 dark:text-amber-400">
                    No recipients yet — add emails in Edit content.
                  </span>
                ) : (
                  <>
                    To: {adaptedContent.email.recipients.length} recipient
                    {adaptedContent.email.recipients.length === 1 ? "" : "s"}{" "}
                    ({adaptedContent.email.recipients.slice(0, 2).join(", ")}
                    {adaptedContent.email.recipients.length > 2
                      ? ", …"
                      : ""}
                    )
                  </>
                )}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Preview: {truncatePreview(adaptedContent.email.preview_text, 80)}
              </p>
              <p className="mt-3 whitespace-pre-wrap text-foreground/90">
                {truncatePreview(adaptedContent.email.body, 240)}
              </p>
            </>
          }
        />
      </div>
    </div>
  );
}

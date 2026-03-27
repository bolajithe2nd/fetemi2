"use client";

import { useState } from "react";
import { useWizardStore } from "@/lib/store";
import { publishContent } from "@/lib/api";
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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import {
  AlertCircle,
  Globe,
  Mail,
  CalendarIcon,
  Send,
  Clock,
  CheckCircle2,
  Expand,
  Shrink,
} from "lucide-react";

function parseHashtagList(raw: string): string[] {
  return raw
    .split(/[,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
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
  children,
  state,
  expanded,
  onToggleExpand,
  onToggleMode,
  onDateChange,
  onTimeChange,
  onPublish,
}: {
  channel: "linkedin" | "email";
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  state: ChannelState;
  expanded: boolean;
  onToggleExpand: () => void;
  onToggleMode: (checked: boolean) => void;
  onDateChange: (date: Date | undefined) => void;
  onTimeChange: (time: string) => void;
  onPublish: () => void;
}) {
  const canPublish = state.published
    ? false
    : state.isSchedule
      ? !!(state.date && state.time)
      : true;

  return (
    <Card
      className={`h-full transition-all duration-300 lg:min-h-[42rem] ${
        state.published ? "ring-2 ring-green-500/50 border-green-500/30" : ""
      }`}
    >
      <CardHeader className="space-y-1">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              channel === "linkedin"
                ? "bg-blue-500/10 text-blue-600"
                : "bg-purple-500/10 text-purple-600"
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <CardTitle className="text-lg">{title}</CardTitle>
          {state.published && (
            <Badge
              variant="secondary"
              className="ml-auto bg-green-500/10 text-green-600"
            >
              <CheckCircle2 className="mr-1 h-3 w-3" />
              Done
            </Badge>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleExpand}
            className={state.published ? "" : "ml-auto"}
          >
            {expanded ? (
              <>
                <Shrink className="h-4 w-4" />
                Collapse
              </>
            ) : (
              <>
                <Expand className="h-4 w-4" />
                Expand
              </>
            )}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col space-y-4">
        {children}

        {/* Divider */}
        <div className="border-t pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {state.isSchedule ? (
                <Clock className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Send className="h-4 w-4 text-muted-foreground" />
              )}
              <span className="text-sm font-medium">
                {state.isSchedule ? "Schedule" : "Publish now"}
              </span>
            </div>
            <Switch
              checked={state.isSchedule}
              onCheckedChange={onToggleMode}
              disabled={state.published || state.publishing}
            />
          </div>

          {state.isSchedule && (
            <div className="mt-4 flex flex-col gap-3 sm:flex-row animate-in fade-in slide-in-from-top-2 duration-300">
              <Popover>
                <PopoverTrigger
                  className="inline-flex items-center justify-start gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-normal shadow-sm hover:bg-accent hover:text-accent-foreground w-full sm:w-auto disabled:pointer-events-none disabled:opacity-50"
                  disabled={state.published || state.publishing}
                >
                    <CalendarIcon className="h-4 w-4" />
                    {state.date
                      ? state.date.toLocaleDateString()
                      : "Pick a date"}
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={state.date}
                    onSelect={onDateChange}
                    disabled={(d) => d < new Date()}
                  />
                </PopoverContent>
              </Popover>
              <Input
                type="time"
                value={state.time}
                onChange={(e) => onTimeChange(e.target.value)}
                className="w-full sm:w-36"
                disabled={state.published || state.publishing}
              />
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter>
        <Button
          onClick={onPublish}
          disabled={!canPublish || state.publishing}
          className="w-full h-11 font-semibold transition-all"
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
          ) : (
            <span className="flex items-center gap-2">
              <Send className="h-4 w-4" />
              Confirm &amp; Publish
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
  const [expanded, setExpanded] = useState<{
    linkedin: boolean;
    email: boolean;
  }>({
    linkedin: false,
    email: false,
  });

  if (!adaptedContent) return null;

  const handlePublish = async (channel: "linkedin" | "email") => {
    const state = channel === "linkedin" ? linkedin : email;
    const setState = channel === "linkedin" ? setLinkedin : setEmail;

    setState((prev) => ({ ...prev, publishing: true }));
    setError(null);

    try {
      let scheduledAt: string | undefined;

      if (state.isSchedule && state.date && state.time) {
        const [hours, minutes] = state.time.split(":").map(Number);
        const dt = new Date(state.date);
        dt.setHours(hours, minutes, 0, 0);
        scheduledAt = dt.toISOString();
      }

      const snapshot = useWizardStore.getState().adaptedContent;
      if (!snapshot) throw new Error("No adapted content to publish.");

      const result = await publishContent({
        channel,
        action: state.isSchedule ? "schedule" : "now",
        scheduled_at: scheduledAt,
        ...(channel === "linkedin"
          ? { linkedin: snapshot.linkedin }
          : { email: snapshot.email }),
      });

      setState((prev) => ({ ...prev, publishing: false, published: true }));
      toast.success(result.message);
    } catch (err) {
      setState((prev) => ({ ...prev, publishing: false }));
      const msg =
        err instanceof Error ? err.message : "Publishing failed. Please try again.";
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
          <Send className="h-7 w-7 text-primary" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">
          Publish Your Content
        </h2>
        <p className="text-muted-foreground">
          Edit the adapted content as needed, then publish or schedule delivery
          for each channel.
        </p>
      </div>

      {/* Error */}
      {error && (
        <Alert variant="destructive" className="animate-in fade-in duration-300">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Channel Cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* LinkedIn */}
        <ChannelCard
          channel="linkedin"
          title="LinkedIn"
          icon={Globe}
          state={linkedin}
          expanded={expanded.linkedin}
          onToggleExpand={() =>
            setExpanded((prev) => ({ ...prev, linkedin: !prev.linkedin }))
          }
          onToggleMode={(checked) =>
            setLinkedin((prev) => ({ ...prev, isSchedule: checked }))
          }
          onDateChange={(date) =>
            setLinkedin((prev) => ({ ...prev, date }))
          }
          onTimeChange={(time) =>
            setLinkedin((prev) => ({ ...prev, time }))
          }
          onPublish={() => handlePublish("linkedin")}
        >
          <div className="space-y-3">
            <label className="text-sm font-medium">Post Body</label>
            <Textarea
              value={adaptedContent.linkedin.body}
              onChange={(e) =>
                updateAdaptedLinkedin({ body: e.target.value })
              }
              disabled={linkedin.published || linkedin.publishing}
              rows={expanded.linkedin ? 22 : 14}
              className="resize-y min-h-[8rem] text-sm bg-background"
            />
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
                  updateAdaptedLinkedin({
                    hashtags: parseHashtagList(e.target.value),
                  })
                }
                disabled={linkedin.published || linkedin.publishing}
                placeholder="#Marketing, #LinkedIn, …"
                className="bg-background text-sm"
              />
              <div className="flex flex-wrap gap-2">
                {adaptedContent.linkedin.hashtags.map((tag, i) => (
                  <Badge key={`${tag}-${i}`} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </ChannelCard>

        {/* Email */}
        <ChannelCard
          channel="email"
          title="Email Newsletter"
          icon={Mail}
          state={email}
          expanded={expanded.email}
          onToggleExpand={() =>
            setExpanded((prev) => ({ ...prev, email: !prev.email }))
          }
          onToggleMode={(checked) =>
            setEmail((prev) => ({ ...prev, isSchedule: checked }))
          }
          onDateChange={(date) =>
            setEmail((prev) => ({ ...prev, date }))
          }
          onTimeChange={(time) =>
            setEmail((prev) => ({ ...prev, time }))
          }
          onPublish={() => handlePublish("email")}
        >
          <div className="space-y-3">
            <div className="space-y-2">
              <label className="text-sm font-medium">Subject Line</label>
              <Input
                value={adaptedContent.email.subject}
                onChange={(e) =>
                  updateAdaptedEmail({ subject: e.target.value })
                }
                disabled={email.published || email.publishing}
                className="bg-background"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Preview Text</label>
              <Input
                value={adaptedContent.email.preview_text}
                onChange={(e) =>
                  updateAdaptedEmail({ preview_text: e.target.value })
                }
                disabled={email.published || email.publishing}
                className="bg-background"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Email Body</label>
              <Textarea
                value={adaptedContent.email.body}
                onChange={(e) =>
                  updateAdaptedEmail({ body: e.target.value })
                }
                disabled={email.published || email.publishing}
                rows={expanded.email ? 22 : 14}
                className="resize-y min-h-[8rem] text-sm bg-background"
              />
            </div>
          </div>
        </ChannelCard>
      </div>
    </div>
  );
}

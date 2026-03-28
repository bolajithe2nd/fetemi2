"use client";

import { useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import type { ContentStatus } from "@/generated/prisma/enums";
import { Wizard } from "@/components/wizard/Wizard";
import { useWizardStore } from "@/lib/store";

function CreateInner() {
  const searchParams = useSearchParams();
  const hydrateFromServerDraft = useWizardStore((s) => s.hydrateFromServerDraft);
  const reset = useWizardStore((s) => s.reset);

  useEffect(() => {
    const draftId = searchParams.get("draftId");
    let cancelled = false;

    (async () => {
      reset();
      if (draftId) {
        try {
          const r = await fetch(`/api/drafts/${draftId}`);
          if (!r.ok || cancelled) return;
          const d = (await r.json()) as {
            id: string;
            status: ContentStatus;
            payload: unknown;
          };
          if (!cancelled) hydrateFromServerDraft(d);
        } catch {
          /* ignore */
        }
      }
      /* No draftId: fresh session — do not create a server row until content is generated. */
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, hydrateFromServerDraft, reset]);

  return <Wizard />;
}

export default function CreatePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading…</div>}>
      <CreateInner />
    </Suspense>
  );
}

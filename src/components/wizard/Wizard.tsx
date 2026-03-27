"use client";

import dynamic from "next/dynamic";
import { useWizardStore } from "@/lib/store";
import { InputStep } from "./InputStep";
import { ReviewStep } from "./ReviewStep";
import { PublishStep } from "./PublishStep";

const StepIndicator = dynamic(
  () => import("./StepIndicator").then((m) => m.StepIndicator),
  { ssr: false },
);

export function Wizard() {
  const step = useWizardStore((s) => s.step);

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between mb-4">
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
          </div>
          <StepIndicator />
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 px-4 py-8 sm:px-6">
        {step === 1 && <InputStep />}
        {step === 2 && <ReviewStep />}
        {step === 3 && <PublishStep />}
      </main>

      {/* Footer */}
      <footer className="border-t py-4 text-center text-xs text-muted-foreground">
        Fetemi · ContentFlow · Internal tool · &copy;{" "}
        {new Date().getFullYear()}
      </footer>
    </div>
  );
}

"use client";

import { useWizardStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const stepLabels = ["Content Input", "Draft Review", "Publish"];

export function StepIndicator() {
  const step = useWizardStore((s) => s.step);

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Step
          </span>
          <span className="text-sm font-semibold text-foreground">
            {step} / {stepLabels.length}
          </span>
        </div>
        {/* <div className="text-xs font-medium text-muted-foreground sm:text-sm sm:font-semibold sm:text-foreground">
          {stepLabels[step - 1]}
        </div> */}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {stepLabels.map((label, i) => {
          const stepNum = i + 1;
          const isDone = stepNum <= step;
          const isActive = stepNum === step;

          return (
            <div key={label} className="min-w-0">
              <div
                className={cn(
                  "h-1 w-full rounded-full transition-colors duration-300",
                  isDone ? "bg-primary" : "bg-border",
                )}
                aria-hidden
              />
              <p
                aria-current={isActive ? "step" : undefined}
                className={cn(
                  "mt-2 truncate text-[11px] sm:text-xs",
                  isActive
                    ? "font-semibold text-foreground"
                    : isDone
                      ? "font-medium text-foreground/85"
                      : "text-muted-foreground",
                )}
                title={label}
              >
                {label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

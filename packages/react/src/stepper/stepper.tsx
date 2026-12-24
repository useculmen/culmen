"use client";

import { stepperMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { useId } from "react";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type { StepperProps } from "./types.ts";

export function Stepper({
  orientation = "horizontal",
  steps,
  current,
  onCurrentChange,
  completedLabel,
  className,
  "aria-label": label,
  ...rest
}: StepperProps) {
  const { t } = useMessages(stepperMessages);
  const id = useId();
  return (
    <nav
      {...rest}
      aria-label={label ?? t("stepper.label")}
      className={classes("culmen-stepper", className)}
      data-orientation={orientation}
    >
      <ol className="culmen-stepper__list">
        {steps.map(({ label: name, description, invalid = false, reachable }, index) => {
          const isCurrent = index === current;
          const isComplete = index < current;
          const isMarked = invalid || isComplete;
          const canGo =
            onCurrentChange !== undefined && (isCurrent || (reachable ?? index < current));
          const stateId = canGo && isMarked ? `${id}-${index}-state` : undefined;
          const descriptionId = canGo && description ? `${id}-${index}-description` : undefined;
          return (
            <li
              key={index}
              className="culmen-stepper__step"
              data-state={isComplete ? "complete" : isCurrent ? "current" : "upcoming"}
              data-invalid={invalid ? "" : undefined}
              aria-current={isCurrent ? "step" : undefined}
            >
              <span className="culmen-stepper__marker" aria-hidden="true" />
              {canGo ? (
                <button
                  className="culmen-stepper__label"
                  type="button"
                  aria-describedby={classes(stateId, descriptionId) || undefined}
                  aria-disabled={isCurrent ? "true" : undefined}
                  onClick={(event) => {
                    if (!isCurrent)
                      onCurrentChange(index, changeFrom("step-press", event.nativeEvent));
                  }}
                >
                  {name}
                </button>
              ) : (
                <span className="culmen-stepper__label">{name}</span>
              )}
              {isMarked && (
                <span className="culmen-stepper__state" id={stateId}>
                  {invalid ? t("stepper.invalid") : (completedLabel ?? t("stepper.completed"))}
                </span>
              )}
              {description && (
                <span className="culmen-stepper__description" id={descriptionId}>
                  {description}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

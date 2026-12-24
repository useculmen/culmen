"use client";

import { isCurrentStep, planMessages, planStepIcons } from "@culmen/core";
import { useId } from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { PlanProps } from "./types.ts";

export function Plan({
  streaming = false,
  title,
  steps,
  statusLabels,
  className,
  ...rest
}: PlanProps) {
  const { t } = useMessages(planMessages);
  const titleId = useId();
  return (
    <section
      {...rest}
      className={classes("culmen-plan", className)}
      data-streaming={streaming ? "" : undefined}
      aria-busy={streaming ? "true" : undefined}
      aria-labelledby={titleId}
    >
      <p className="culmen-plan__title" id={titleId}>
        {title}
      </p>
      <ol className="culmen-plan__steps">
        {steps.map(({ label, status }, index) => (
          <li
            key={index}
            className="culmen-plan__step"
            data-status={status}
            aria-current={isCurrentStep(status) ? "step" : undefined}
          >
            <Icon
              className="culmen-plan__marker"
              icon={planStepIcons[status]}
              size="sm"
              decorative
            />
            <span className="culmen-plan__label">{label}</span>
            <span className="culmen-plan__status">
              {statusLabels?.[status] ?? t(`plan.${status}`)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

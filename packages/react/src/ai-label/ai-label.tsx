"use client";

import { aiLabelMessages } from "@culmen/core";
import { generateIcon } from "@culmen/icons";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { AiLabelProps } from "./types.ts";

export function AiLabel({
  work = "written",
  confidence = "unstated",
  className,
  children,
  ...rest
}: AiLabelProps) {
  const { t } = useMessages(aiLabelMessages);
  return (
    <span
      {...rest}
      className={classes("culmen-ai-label", className)}
      data-work={work}
      data-confidence={confidence}
    >
      <Icon className="culmen-ai-label__icon" icon={generateIcon} size="sm" decorative />
      <span className="culmen-ai-label__work">{t(`aiLabel.${work}`)}</span>
      {confidence !== "unstated" && (
        <span className="culmen-ai-label__confidence">{t(`aiLabel.${confidence}`)}</span>
      )}
      {children && <span className="culmen-ai-label__reason">{children}</span>}
    </span>
  );
}

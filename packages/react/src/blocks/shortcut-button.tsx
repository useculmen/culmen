"use client";

import type { IconSource } from "@culmen/icons";
import { useShortcutHint } from "@ui-sdk/react/shortcuts";
import type { ReactNode } from "react";
import { Icon } from "../icon/icon.tsx";
import { Tooltip, type TooltipTriggerProps } from "../tooltip/index.ts";

interface ShortcutButtonProps extends Omit<TooltipTriggerProps, "className" | "children"> {
  keys: string;
  startIcon?: IconSource;
  icon?: IconSource;
  children?: ReactNode;
}

export function ShortcutButton({ keys, startIcon, icon, children, ...rest }: ShortcutButtonProps) {
  const hint = useShortcutHint(keys);
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        {...rest}
        className={icon ? "culmen-icon-button" : ""}
        aria-keyshortcuts={hint.ariaKeyshortcuts}
      >
        {icon ? (
          <Icon icon={icon} size={rest.size ?? "md"} decorative />
        ) : (
          <>
            {startIcon && <Icon icon={startIcon} className="culmen-button__icon" decorative />}
            <span className="culmen-button__label">{children}</span>
          </>
        )}
      </Tooltip.Trigger>
      <Tooltip.Content>{icon ? `${rest["aria-label"]} (${hint.text})` : hint.text}</Tooltip.Content>
    </Tooltip.Root>
  );
}

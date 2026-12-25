"use client";

import { memo } from "react";
import { actionGroupMessages } from "@culmen/core";
import { useShortcutHint } from "@ui-sdk/react/shortcuts";
import { Button } from "../button/button.tsx";
import type { ButtonProps } from "../button/types.ts";
import { classes } from "../classes.ts";
import { useHint } from "../icon-button/hint.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import { useKeptCallback } from "../use-kept.ts";
import type { ActionGroupAction, ActionGroupProps } from "./types.ts";

function TextButton({ hint, ...rest }: Omit<ButtonProps, "ref"> & { hint: string | undefined }) {
  const { anchor, tip } = useHint<HTMLButtonElement>(hint);
  return (
    <>
      <Button {...rest} ref={anchor} />
      {tip}
    </>
  );
}

const ActionButton = memo(function ActionButton({
  value,
  label,
  icon,
  primary,
  labelHidden,
  keys,
  disabled,
  onPress,
}: ActionGroupAction & { onPress: (value: string) => void }) {
  const shortcut = useShortcutHint(keys ?? "");
  const shared = {
    className: "culmen-action-group__action",
    "data-primary": primary ? "" : undefined,
    "aria-disabled": disabled ? "true" : undefined,
    "aria-keyshortcuts": keys ? shortcut.ariaKeyshortcuts : undefined,
    onClick: () => {
      if (!disabled) onPress(value);
    },
  } as const;
  if (labelHidden && icon)
    return (
      <IconButton
        {...shared}
        variant={primary ? "solid" : "ghost"}
        icon={icon}
        aria-label={label}
        tooltip={keys ? `${label} (${shortcut.text})` : label}
      />
    );
  return (
    <TextButton
      {...shared}
      {...(icon ? { startIcon: icon } : {})}
      variant={primary ? "solid" : "outline"}
      hint={keys && shortcut.text}
    >
      {label}
    </TextButton>
  );
});

export function ActionGroup({ actions, onAction, className, ...rest }: ActionGroupProps) {
  const { t } = useMessages(actionGroupMessages);
  const folded = actions.filter(({ primary }) => !primary);
  const press = useKeptCallback((value: string) => onAction?.(value));
  return (
    <div
      role="group"
      {...rest}
      className={classes("culmen-action-group", className)}
      data-collapsible={folded.length > 1 ? "" : undefined}
    >
      <>
        {actions.map((action) => (
          <ActionButton key={action.value} {...action} onPress={press} />
        ))}
      </>
      {folded.length > 1 && (
        <ActionMenu
          className="culmen-action-group__more"
          size="md"
          aria-label={t("actionGroup.more")}
          items={folded.map(({ value, label, icon, disabled, keys }) => ({
            id: value,
            label,
            icon,
            disabled,
            keys,
            onSelect: () => press(value),
          }))}
        />
      )}
    </div>
  );
}

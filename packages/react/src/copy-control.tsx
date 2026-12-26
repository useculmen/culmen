"use client";

import { copiedIcon, copyIcon, errorIcon } from "@culmen/icons";
import { memo, useEffect, useEffectEvent, useRef, useState, type MouseEvent } from "react";
import { announce, copyButtonMessages } from "@culmen/core";
import { Button } from "./button/button.tsx";
import { IconButton } from "./icon-button/icon-button.tsx";
import { useMessages } from "./locale/locale.tsx";
import { present } from "./present.ts";
import { sameProps, useKeptCallback } from "./use-kept.ts";
import type { CopyControlProps } from "./copy-button/types.ts";

const KeptIconButton = memo(IconButton, sameProps);

export const announceCopy = (text: string, isRefused: boolean, button: HTMLButtonElement) => {
  if (text)
    announce(text, {
      from: button,
      priority: isRefused ? "now" : "next",
      level: isRefused ? "quiet" : "brief",
    });
};

const textOf = (value: CopyControlProps["value"]) =>
  typeof value === "function" ? value() : value;

export function CopyControl({
  variant = "ghost",
  size = "md",
  value,
  label,
  copiedLabel,
  children,
  onCopied,
  onClick,
  isStreamed = false,
  onStatus,
  tooltip,
  ...rest
}: CopyControlProps) {
  const { t } = useMessages(copyButtonMessages);
  const [outcome, setOutcome] = useState<"copied" | "failed">();
  const current = useRef(value);
  const shown = useRef<{ value: CopyControlProps["value"]; button: HTMLButtonElement }>(undefined);
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isGone = useRef(false);
  const clear = useKeptCallback(() => {
    if (!shown.current) return;
    const { button } = shown.current;
    shown.current = undefined;
    clearTimeout(reset.current);
    setOutcome(undefined);
    onStatus("", false, button);
  });
  const follow = useEffectEvent((next: CopyControlProps["value"]) => {
    if (next !== shown.current?.value && !isStreamed) clear();
  });
  useEffect(() => {
    current.current = value;
    follow(value);
  }, [value]);
  useEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
      clearTimeout(reset.current);
    };
  }, []);
  const copy = useKeptCallback(async (event: MouseEvent<HTMLButtonElement>) => {
    const { currentTarget } = event;
    onClick?.(event);
    let written = "";
    let isCopied = true;
    try {
      written = textOf(value);
      await navigator.clipboard.writeText(written);
    } catch {
      isCopied = false;
    }
    if (!isGone.current && (isStreamed || value === current.current)) {
      clearTimeout(reset.current);
      shown.current = { value, button: currentTarget };
      setOutcome(isCopied ? "copied" : "failed");
      onStatus(
        isCopied ? (copiedLabel ?? t("copyButton.copied")) : t("copyButton.failed"),
        !isCopied,
        currentTarget,
      );
      reset.current = setTimeout(clear, 2000);
    }
    if (isCopied) onCopied?.(written);
  });
  const icon = outcome === "copied" ? copiedIcon : outcome === "failed" ? errorIcon : copyIcon;
  const name = label ?? t("copyButton.copy");
  if (!present(children))
    return (
      <KeptIconButton
        {...rest}
        variant={variant}
        size={size}
        tooltip={tooltip ?? (label || t("copyButton.copy"))}
        type="button"
        icon={icon}
        aria-label={name}
        onClick={copy}
      />
    );
  return (
    <Button
      {...rest}
      variant={variant}
      size={size}
      type="button"
      startIcon={icon}
      aria-label={label}
      onClick={copy}
    >
      {children}
    </Button>
  );
}

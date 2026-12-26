import { children, createEffect, createSignal, merge, omit, onCleanup, Show } from "solid-js";
import { copiedIcon, copyIcon, errorIcon } from "@culmen/icons";
import { announce, copyButtonMessages } from "@culmen/core";
import { Button } from "./button/button.tsx";
import { IconButton, type IconButtonProps } from "./icon-button/icon-button.tsx";
import { useMessages } from "./locale/locale.tsx";
import { isShown } from "./shown.ts";
import type { CopyButtonProps } from "./copy-button/copy-button.tsx";

export const announceCopy = (text: string, isRefused: boolean, button: HTMLButtonElement) => {
  if (text)
    announce(text, {
      from: button,
      priority: isRefused ? "now" : "next",
      level: isRefused ? "quiet" : "brief",
    });
};

const textOf = (value: string | (() => string)) => (typeof value === "function" ? value() : value);

export interface CopyControlProps extends Omit<CopyButtonProps, "value"> {
  value: string | (() => string);
  isStreamed?: boolean;
  onStatus: (text: string, isRefused: boolean, button: HTMLButtonElement) => void;
}

export function CopyControl(props: CopyControlProps) {
  const { t } = useMessages(copyButtonMessages);
  const merged = merge({ variant: "ghost", size: "md" } as const, props);
  const rest = omit(
    merged,
    "value",
    "label",
    "copiedLabel",
    "children",
    "onCopied",
    "onClick",
    "isStreamed",
    "onStatus",
    "tooltip",
  );
  const [outcome, setOutcome] = createSignal<"copied" | "failed">();
  const text = children(() => merged.children);
  let shown:
    | {
        value: CopyControlProps["value"];
        button: HTMLButtonElement;
        report: CopyControlProps["onStatus"];
      }
    | undefined;
  let reset: ReturnType<typeof setTimeout> | undefined;
  let isGone = false;
  onCleanup(() => {
    isGone = true;
    clearTimeout(reset);
  });
  const clear = () => {
    if (!shown) return;
    const { button, report } = shown;
    shown = undefined;
    clearTimeout(reset);
    setOutcome(undefined);
    report("", false, button);
  };
  createEffect(
    () => merged.value,
    (value) => {
      if (value !== shown?.value && !merged.isStreamed) clear();
    },
  );
  const copy = async (event: Parameters<NonNullable<CopyButtonProps["onClick"]>>[0]) => {
    const button = event.currentTarget;
    merged.onClick?.(event);
    const value = merged.value;
    let written = "";
    let isCopied = true;
    try {
      written = textOf(value);
      await navigator.clipboard.writeText(written);
    } catch {
      isCopied = false;
    }
    if (!isGone && (merged.isStreamed || value === merged.value)) {
      clearTimeout(reset);
      const report = merged.onStatus;
      shown = { value, button, report };
      setOutcome(isCopied ? "copied" : "failed");
      report(
        isCopied ? (merged.copiedLabel ?? t("copyButton.copied")) : t("copyButton.failed"),
        !isCopied,
        button,
      );
      reset = setTimeout(clear, 2000);
    }
    if (isCopied) merged.onCopied?.(written);
  };
  const icon = () =>
    outcome() === "copied" ? copiedIcon : outcome() === "failed" ? errorIcon : copyIcon;
  return (
    <Show
      when={isShown(text())}
      fallback={
        <IconButton
          {...(rest as Omit<IconButtonProps, "icon" | "aria-label">)}
          tooltip={merged.tooltip ?? (merged.label || t("copyButton.copy"))}
          type="button"
          icon={icon()}
          aria-label={merged.label ?? t("copyButton.copy")}
          onClick={copy}
        />
      }
    >
      <Button {...rest} type="button" startIcon={icon()} aria-label={merged.label} onClick={copy}>
        {text()}
      </Button>
    </Show>
  );
}

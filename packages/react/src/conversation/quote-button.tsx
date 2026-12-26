"use client";

import { conversationMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { watchQuotes, type QuoteWatch } from "@culmen/core/engines/quote";
import { quoteIcon } from "@culmen/icons";
import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { ConversationProps } from "./types.ts";

export interface QuoteButtonProps {
  log: HTMLElement;
  label: string | undefined;
  onQuote: NonNullable<ConversationProps["onQuote"]>;
}

const keepSelection = (event: MouseEvent) => event.preventDefault();

export function QuoteButton({ log, label, onQuote }: QuoteButtonProps) {
  const { t } = useMessages(conversationMessages);
  const [isShown, setIsShown] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const watch = useRef<QuoteWatch>(null);
  useLayoutEffect(() => {
    watch.current = watchQuotes({
      log,
      origin: button.current!.parentElement!,
      control: () => button.current ?? undefined,
      onShow: setIsShown,
    });
    return watch.current.stop;
  }, [log]);
  useLayoutEffect(() => {
    if (isShown) watch.current?.place();
  }, [isShown]);
  const quote = ({ nativeEvent }: MouseEvent) => {
    const text = watch.current?.read();
    if (text === undefined) return;
    const details = changeFrom("quote-press", nativeEvent);
    onQuote(text, details);
    if (!details.canceled) watch.current?.finish();
  };
  return (
    <Button
      ref={button}
      className="culmen-conversation__quote"
      variant="outline"
      size="sm"
      startIcon={quoteIcon}
      hidden={!isShown}
      onMouseDown={keepSelection}
      onClick={quote}
    >
      {label ?? t("conversation.quote")}
    </Button>
  );
}

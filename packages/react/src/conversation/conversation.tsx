"use client";

import {
  announceMessages,
  conversationMessages,
  followScroll,
  muteLiveRegion,
  scrollToEnd,
} from "@culmen/core";
import { arrowDownIcon } from "@culmen/icons";
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { classes } from "../classes.ts";
import { ConnectionLine } from "../connection-line.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import type { ConversationProps } from "./types.ts";

const loadQuoteButton = () => import("./quote-button.tsx");

export function Conversation({
  virtual = false,
  jumpLabel,
  connection,
  onQuote,
  quoteLabel,
  className,
  children,
  ref,
  ...rest
}: ConversationProps) {
  const words = useMessages(conversationMessages);
  const [away, setAway] = useState(false);
  const [quoting, setQuoting] = useState<
    Awaited<ReturnType<typeof loadQuoteButton>> & { log: HTMLElement }
  >();
  const isQuotable = onQuote !== undefined;
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(viewport, ref), [ref]);
  const translate = useEffectEvent((...given: Parameters<typeof words.t>) => words.t(...given));
  const localeNow = useEffectEvent(() => words.locale);
  useLayoutEffect(() => {
    const stopFollowing = followScroll(viewport.current!, content.current!, (following) =>
      setAway(!following),
    );
    return () => {
      stopFollowing();
      setAway(false);
    };
  }, []);
  useLayoutEffect(() => muteLiveRegion(viewport.current!), []);
  useEffect(() => announceMessages(content.current!, translate as typeof words.t, localeNow), []);
  useEffect(() => {
    if (!isQuotable) return;
    loadQuoteButton().then(
      (loaded) => viewport.current && setQuoting({ ...loaded, log: viewport.current }),
      () => {},
    );
  }, [isQuotable]);
  return (
    <div
      className={classes("culmen-conversation", className)}
      data-scrolled-away={away ? "" : undefined}
      data-virtual={virtual ? "" : undefined}
    >
      <div {...rest} ref={attach} className="culmen-conversation__viewport" role="log" tabIndex={0}>
        <div ref={content} className="culmen-conversation__content">
          {children}
        </div>
      </div>
      <ConnectionLine className="culmen-conversation__connection" connection={connection} />
      <IconButton
        className="culmen-conversation__jump"
        icon={arrowDownIcon}
        aria-label={jumpLabel ?? words.t("conversation.jump")}
        variant="outline"
        size="sm"
        hidden={!away}
        onClick={() => {
          scrollToEnd(viewport.current!);
          viewport.current!.focus({ preventScroll: true });
        }}
      />
      {onQuote && quoting && (
        <quoting.QuoteButton log={quoting.log} label={quoteLabel} onQuote={onQuote} />
      )}
    </div>
  );
}

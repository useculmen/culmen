"use client";

import { announceMessages, conversationMessages, followScroll, scrollToEnd } from "@culmen/core";
import { arrowDownIcon } from "@culmen/icons";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { classes } from "../classes.ts";
import { ConnectionLine } from "../connection-line.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import type { ConversationProps } from "./types.ts";

export function Conversation({
  virtual = false,
  jumpLabel,
  connection,
  className,
  children,
  ref,
  ...rest
}: ConversationProps) {
  const words = useMessages(conversationMessages);
  const latest = useRef(words);
  const [away, setAway] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(viewport, ref), [ref]);
  useLayoutEffect(() => {
    latest.current = words;
  });
  useLayoutEffect(() => {
    const stopFollowing = followScroll(viewport.current!, content.current!, (following) =>
      setAway(!following),
    );
    return () => {
      stopFollowing();
      setAway(false);
    };
  }, []);
  useEffect(
    () =>
      announceMessages(
        content.current!,
        ((key, ...values) => latest.current.t(key, ...values)) as typeof words.t,
        () => latest.current.locale,
      ),
    [],
  );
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
    </div>
  );
}

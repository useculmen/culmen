"use client";

import { commentsMessages, isPressOnCard, type CommentThread } from "@culmen/core";
import type { PromptOptionSource } from "@culmen/core/engines/prompt";
import { useLayoutEffect, useRef } from "react";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { CommentField } from "./comment-field.tsx";
import type { Panel } from "./panel.ts";
import { Thread, type Offers } from "./thread.tsx";

interface NewThreadProps {
  panel: Panel;
  id: string;
  about: string | undefined;
  mentions: PromptOptionSource | undefined;
  submitShortcut: "enter" | "mod+enter" | undefined;
}

function NewThread({ panel, id, about, mentions, submitShortcut }: NewThreadProps) {
  const { t } = useMessages(commentsMessages);
  return (
    <div className="culmen-comments__thread">
      <p className="culmen-comments__about">{about ?? t("comments.everything")}</p>
      <CommentField
        id={id}
        drafts={panel.drafts}
        label={t("comments.write")}
        placeholder={t(mentions ? "comments.writeHint" : "comments.write")}
        submitLabel={t("comments.add")}
        mentions={mentions}
        submitShortcut={submitShortcut}
        onSend={(body, event) => panel.send(id, body, event)}
        onEscape={(event) => panel.discardEmpty(id, event.nativeEvent)}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={(event) => panel.discard(id, "remove-press", event.nativeEvent)}
        >
          {t("comments.discard")}
        </Button>
      </CommentField>
    </div>
  );
}

export interface CardProps extends NewThreadProps {
  thread: CommentThread | undefined;
  isShown: boolean;
  offers: Offers;
}

export function Card({
  panel,
  id,
  about,
  thread,
  isShown,
  offers,
  mentions,
  submitShortcut,
}: CardProps) {
  const element = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => panel.attach(id, element.current!), [panel, id]);
  return (
    <li
      className="culmen-comments__item"
      ref={element}
      data-current={isShown ? "" : undefined}
      onClick={(event) => {
        if (!thread || !event.currentTarget.contains(event.target as Node)) return;
        if (isPressOnCard(event.nativeEvent)) panel.open(id, event.nativeEvent);
      }}
      onFocus={(event) => {
        if (event.currentTarget.contains(event.target)) panel.enter(id, event.target);
      }}
    >
      {thread ? (
        <Thread
          panel={panel}
          thread={thread}
          isOpen={isShown}
          offers={offers}
          mentions={mentions}
          submitShortcut={submitShortcut}
        />
      ) : (
        <NewThread
          panel={panel}
          id={id}
          about={about}
          mentions={mentions}
          submitShortcut={submitShortcut}
        />
      )}
    </li>
  );
}

"use client";

import { moveQueued, promptInputMessages, type QueuedPrompt } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { arrowDownIcon, arrowUpIcon, closeIcon, editIcon, sendIcon } from "@culmen/icons";
import { useState } from "react";
import { flushSync } from "react-dom";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import type { MenuAction } from "../menu/types.ts";
import { useSpeaker } from "../speak.ts";
import type { QueuedPromptsProps } from "./types.ts";

export function QueuedPrompts({
  queue,
  disabled = false,
  onRemove,
  onEdit,
  onSend,
  onOrderChange,
}: QueuedPromptsProps) {
  const { t } = useMessages(promptInputMessages);
  const speaker = useSpeaker<HTMLSpanElement>(() => ({ level: "quiet" }));
  const [moved, setMoved] = useState<{ order: string; text: string }>();
  const orderNow = queue.map(({ id }) => id).join("\n");
  const canMove = onOrderChange !== undefined && queue.length > 1;
  const hasMenu = onEdit !== undefined || canMove;

  const move = (id: string, step: 1 | -1, event: Event, button: HTMLButtonElement) => {
    const order = moveQueued(queue, id, step);
    if (!flushSync(() => onOrderChange?.(order, event))) return;
    button.focus();
    setMoved({
      order: order.join("\n"),
      text: t("promptInput.movedInQueue", { place: order.indexOf(id) + 1, count: order.length }),
    });
  };

  const actions = (prompt: QueuedPrompt, index: number): MenuAction[] => [
    ...(onEdit
      ? [
          {
            id: "edit",
            label: t("promptInput.editQueued"),
            icon: editIcon,
            onSelect: () => onEdit(prompt),
          },
        ]
      : []),
    ...(canMove
      ? ([-1, 1] as const).map((step) => ({
          id: step < 0 ? "up" : "down",
          label: t(step < 0 ? "promptInput.moveUp" : "promptInput.moveDown"),
          icon: step < 0 ? arrowUpIcon : arrowDownIcon,
          disabled: queue[index + step] === undefined,
          onSelect: (event: Event, button: HTMLButtonElement) =>
            move(prompt.id, step, event, button),
        }))
      : []),
    ...(onRemove
      ? [
          {
            id: "remove",
            label: t("promptInput.removeQueued"),
            icon: closeIcon,
            onSelect: (event: Event) => onRemove(prompt.id, changeFrom("remove-press", event)),
          },
        ]
      : []),
  ];

  return (
    <>
      <span className="culmen-prompt-input__queue-status" role="status" ref={speaker}>
        {queue.length > 0 ? t("promptInput.queued", { count: queue.length }) : ""}
        {moved?.order === orderNow ? ` ${moved.text}` : ""}
      </span>
      {queue.length > 0 && (
        <ul className="culmen-prompt-input__queue" role="list" aria-label={t("promptInput.queue")}>
          {queue.map((prompt, index) => (
            <li key={prompt.id} className="culmen-prompt-input__queued">
              <span className="culmen-prompt-input__queued-text">{prompt.text}</span>
              {onSend && (
                <IconButton
                  className="culmen-prompt-input__send-queued"
                  icon={sendIcon}
                  disabled={disabled}
                  size="sm"
                  tooltip={t("promptInput.sendNow")}
                  aria-label={t("promptInput.sendQueued", { text: prompt.text })}
                  onClick={() => onSend(prompt.id)}
                />
              )}
              {hasMenu ? (
                <ActionMenu
                  className="culmen-prompt-input__queued-menu"
                  disabled={disabled}
                  aria-label={t("promptInput.queuedActions", { text: prompt.text })}
                  items={actions(prompt, index)}
                />
              ) : (
                onRemove && (
                  <IconButton
                    className="culmen-prompt-input__unqueue"
                    icon={closeIcon}
                    disabled={disabled}
                    size="sm"
                    tooltip={false}
                    aria-label={t("promptInput.unqueue", { text: prompt.text })}
                    onClick={(event) =>
                      onRemove(prompt.id, changeFrom("remove-press", event.nativeEvent))
                    }
                  />
                )
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

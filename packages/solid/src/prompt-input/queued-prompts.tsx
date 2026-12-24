import { createSignal, flush, For, Show } from "solid-js";
import {
  moveQueued,
  promptInputMessages,
  type ChangeDetails,
  type QueuedPrompt,
} from "@culmen/core";
import { arrowDownIcon, arrowUpIcon, closeIcon, editIcon, sendIcon } from "@culmen/icons";
import { changeFrom } from "../change.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu, type MenuAction } from "../menu/action-menu.tsx";
import { createSpeaker } from "../speaker.ts";

export interface QueuedPromptsProps {
  queue: readonly QueuedPrompt[];
  disabled?: boolean | undefined;
  onRemove: ((id: string, details: ChangeDetails<"remove-press">) => void) | undefined;
  onEdit?: ((prompt: QueuedPrompt) => void) | undefined;
  onSend?: ((id: string) => void) | undefined;
  onOrderChange?: ((order: string[], event: Event) => boolean) | undefined;
}

export function QueuedPrompts(props: QueuedPromptsProps) {
  const { t } = useMessages(promptInputMessages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const [moved, setMoved] = createSignal<{ order: string[]; text: string }>();
  const movedText = () => {
    const last = moved();
    const now = props.queue.map((prompt) => prompt.id);
    return last && last.order.join("\n") === now.join("\n") ? ` ${last.text}` : "";
  };
  const move = (id: string, step: 1 | -1, event: Event, button: HTMLButtonElement) => {
    const order = moveQueued(props.queue, id, step);
    if (!props.onOrderChange?.(order, event)) return;
    flush();
    button.focus();
    setMoved({
      order,
      text: t("promptInput.movedInQueue", { place: order.indexOf(id) + 1, count: order.length }),
    });
  };
  const actions = (prompt: QueuedPrompt, index: number): MenuAction[] => [
    ...(props.onEdit
      ? [
          {
            id: "edit",
            label: t("promptInput.editQueued"),
            icon: editIcon,
            onSelect: () => props.onEdit!(prompt),
          },
        ]
      : []),
    ...(props.onOrderChange && props.queue.length > 1
      ? ([-1, 1] as const).map((step) => ({
          id: step < 0 ? "up" : "down",
          label: t(step < 0 ? "promptInput.moveUp" : "promptInput.moveDown"),
          icon: step < 0 ? arrowUpIcon : arrowDownIcon,
          disabled: props.queue[index + step] === undefined,
          onSelect: (event: Event, button: HTMLButtonElement) =>
            move(prompt.id, step, event, button),
        }))
      : []),
    ...(props.onRemove
      ? [
          {
            id: "remove",
            label: t("promptInput.removeQueued"),
            icon: closeIcon,
            onSelect: (event: Event) =>
              props.onRemove!(prompt.id, changeFrom("remove-press", event)),
          },
        ]
      : []),
  ];
  const several = () =>
    props.onEdit !== undefined || (props.onOrderChange !== undefined && props.queue.length > 1);
  return (
    <>
      <span class="culmen-prompt-input__queue-status" role="status" ref={speaker}>
        {props.queue.length > 0 ? t("promptInput.queued", { count: props.queue.length }) : ""}
        {movedText()}
      </span>
      <Show when={props.queue.length > 0}>
        <ul class="culmen-prompt-input__queue" role="list" aria-label={t("promptInput.queue")}>
          <For each={props.queue} keyed={(prompt) => prompt.id}>
            {(prompt, index) => (
              <li class="culmen-prompt-input__queued">
                <span class="culmen-prompt-input__queued-text">{prompt().text}</span>
                <Show when={props.onSend}>
                  <IconButton
                    class="culmen-prompt-input__send-queued"
                    icon={sendIcon}
                    disabled={props.disabled ?? false}
                    size="sm"
                    tooltip={t("promptInput.sendNow")}
                    aria-label={t("promptInput.sendQueued", { text: prompt().text })}
                    onClick={() => props.onSend?.(prompt().id)}
                  />
                </Show>
                <Show
                  when={several()}
                  fallback={
                    <Show when={props.onRemove}>
                      <IconButton
                        class="culmen-prompt-input__unqueue"
                        icon={closeIcon}
                        disabled={props.disabled ?? false}
                        size="sm"
                        tooltip={false}
                        aria-label={t("promptInput.unqueue", { text: prompt().text })}
                        onClick={(event) =>
                          props.onRemove?.(prompt().id, changeFrom("remove-press", event))
                        }
                      />
                    </Show>
                  }
                >
                  <ActionMenu
                    class="culmen-prompt-input__queued-menu"
                    disabled={props.disabled ?? false}
                    aria-label={t("promptInput.queuedActions", { text: prompt().text })}
                    items={actions(prompt(), index())}
                  />
                </Show>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </>
  );
}

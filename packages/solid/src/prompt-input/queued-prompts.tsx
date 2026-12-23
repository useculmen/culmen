import { For, Show } from "solid-js";
import { promptInputMessages, type QueuedPrompt } from "@culmen/core";
import { closeIcon } from "@culmen/icons";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface QueuedPromptsProps {
  queue: readonly QueuedPrompt[];
  onRemove: ((id: string) => void) | undefined;
}

export function QueuedPrompts(props: QueuedPromptsProps) {
  const { t } = useMessages(promptInputMessages);
  return (
    <>
      <span class="culmen-prompt-input__queue-status" role="status">
        {props.queue.length > 0 ? t("promptInput.queued", { count: props.queue.length }) : ""}
      </span>
      <Show when={props.queue.length > 0}>
        <ul class="culmen-prompt-input__queue" role="list" aria-label={t("promptInput.queue")}>
          <For each={props.queue} keyed={(prompt) => prompt.id}>
            {(prompt) => (
              <li class="culmen-prompt-input__queued">
                <span class="culmen-prompt-input__queued-text">{prompt().text}</span>
                <Show when={props.onRemove}>
                  <IconButton
                    class="culmen-prompt-input__unqueue"
                    icon={closeIcon}
                    size="sm"
                    tooltip={false}
                    aria-label={t("promptInput.unqueue", { text: prompt().text })}
                    onClick={() => props.onRemove?.(prompt().id)}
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

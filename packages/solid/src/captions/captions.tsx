import { createMemo, For, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { captionLines, captionsMessages, type ChatMessage } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";

export interface CaptionsProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  messages: readonly ChatMessage[];
}

export function Captions(props: CaptionsProps) {
  const { t } = useMessages(captionsMessages);
  const rest = omit(props, "messages", "class");
  const lines = createMemo(() => captionLines(props.messages));
  return (
    <div
      role="group"
      aria-label={t("captions.label")}
      {...rest}
      class={["culmen-captions", props.class]}
    >
      <For each={lines()} keyed={(line) => line.id}>
        {(line) => (
          <p class="culmen-captions__line" data-from={line().from}>
            <span class="culmen-captions__name">
              {line().author ?? t(line().from === "user" ? "captions.you" : "captions.agent")}
            </span>
            <span class="culmen-captions__text">
              <span>{line().text}</span>
            </span>
          </p>
        )}
      </For>
    </div>
  );
}

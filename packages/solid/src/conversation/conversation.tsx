import { createEffect, createSignal, merge, omit, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announceMessages,
  conversationMessages,
  followScroll,
  scrollToEnd,
  type ChangeDetails,
  type SpecProps,
} from "@culmen/core";
import type { RunConnection } from "@culmen/core/engines/runs";
import type spec from "@culmen/core/specs/conversation";
import { arrowDownIcon } from "@culmen/icons";
import { ConnectionLine } from "../connection-line.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";

type ConversationSpecProps = SpecProps<typeof spec>;

export interface ConversationProps
  extends ConversationSpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, "role"> {
  "aria-label": string;
  jumpLabel?: string;
  connection?: RunConnection;
  onQuote?: ((text: string, details: ChangeDetails) => void) | undefined;
  quoteLabel?: string;
  children?: JSX.Element;
}

export function Conversation(props: ConversationProps) {
  const { t, locale } = useMessages(conversationMessages);
  const merged = merge({ virtual: false } as const, props);
  const rest = omit(
    merged,
    "jumpLabel",
    "connection",
    "onQuote",
    "quoteLabel",
    "virtual",
    "class",
    "children",
  );
  const [away, setAway] = createSignal(false);
  const [quoting, setQuoting] = createSignal<typeof import("./quote-button.tsx")>();
  let viewport!: HTMLDivElement;
  let content!: HTMLDivElement;
  onSettled(() => followScroll(viewport, content, (following) => setAway(!following)));
  onSettled(() => announceMessages(content, t, locale));
  createEffect(
    () => merged.onQuote !== undefined,
    (isQuotable) => {
      if (isQuotable) import("./quote-button.tsx").then(setQuoting, () => {});
    },
  );
  return (
    <div
      class={["culmen-conversation", merged.class]}
      data-scrolled-away={away() ? "" : undefined}
      data-virtual={merged.virtual ? "" : undefined}
    >
      <div {...rest} ref={viewport} class="culmen-conversation__viewport" role="log" tabindex="0">
        <div ref={content} class="culmen-conversation__content">
          {merged.children}
        </div>
      </div>
      <ConnectionLine class="culmen-conversation__connection" connection={merged.connection} />
      <IconButton
        class="culmen-conversation__jump"
        icon={arrowDownIcon}
        aria-label={merged.jumpLabel ?? t("conversation.jump")}
        variant="outline"
        size="sm"
        hidden={!away()}
        onClick={() => {
          scrollToEnd(viewport);
          viewport.focus({ preventScroll: true });
        }}
      />
      <Show when={merged.onQuote && quoting()} keyed>
        {({ QuoteButton }) => (
          <QuoteButton
            log={viewport}
            label={merged.quoteLabel}
            onQuote={(text, details) => merged.onQuote?.(text, details)}
          />
        )}
      </Show>
    </div>
  );
}

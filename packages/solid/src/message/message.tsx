import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/message";

type MessageSpecProps = SpecProps<typeof spec>;

export type MessageFrom = NonNullable<MessageSpecProps["from"]>;

export interface MessageProps
  extends MessageSpecProps, Omit<JSX.HTMLAttributes<HTMLElement>, keyof MessageSpecProps> {
  author: string;
  children?: JSX.Element;
}

export function Message(props: MessageProps) {
  const merged = merge({ from: "assistant", streaming: false } as const, props);
  const rest = omit(merged, "from", "streaming", "author", "class", "children");
  return (
    <article
      {...rest}
      class={["culmen-message", merged.class]}
      data-from={merged.from}
      data-streaming={merged.streaming ? "" : undefined}
      aria-busy={merged.streaming ? "true" : undefined}
    >
      <span class="culmen-message__author">{merged.author}</span>
      <div class="culmen-message__content">{merged.children}</div>
    </article>
  );
}

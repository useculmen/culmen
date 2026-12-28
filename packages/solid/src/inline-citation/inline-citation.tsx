import { omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { sourceLink, type Source } from "@culmen/core";
import { callHandler } from "../change.ts";
import { HoverCard, type HoverCardTriggerProps } from "../hover-card/hover-card.tsx";

export interface InlineCitationProps extends Omit<
  JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
  "href"
> {
  href: `#${string}`;
  "aria-label": string;
  children: JSX.Element;
  source?: Source;
}

const reveal = (event: MouseEvent, href: string) => {
  const target = document.getElementById(decodeURIComponent(href.slice(1)));
  if (!target) return;
  event.preventDefault();
  const disclosure = target.closest("details");
  if (disclosure) disclosure.open = true;
  const focusable = target.querySelector<HTMLElement>("a[href]") ?? target;
  focusable.focus();
  focusable.scrollIntoView({ block: "nearest" });
};

export function InlineCitation(props: InlineCitationProps) {
  const rest = omit(props, "class", "children", "source", "onClick");
  const onClick = (event: MouseEvent) => {
    callHandler(props.onClick, event);
    if (!event.defaultPrevented) reveal(event, props.href);
  };
  return (
    <Show
      when={props.source}
      fallback={
        <a {...rest} class={["culmen-citation", props.class]} onClick={onClick}>
          {props.children}
        </a>
      }
    >
      {(source) => (
        <HoverCard.Root>
          <HoverCard.Trigger
            {...(rest as HoverCardTriggerProps)}
            class={["culmen-citation", props.class]}
            onClick={onClick}
          >
            {props.children}
          </HoverCard.Trigger>
          <HoverCard.Content>
            <span class="culmen-citation__title">{source().title}</span>
            <span class="culmen-citation__host">{sourceLink(source().url).host}</span>
            <Show when={source().quote}>
              {(quote) => <q class="culmen-citation__quote">{quote()}</q>}
            </Show>
          </HoverCard.Content>
        </HoverCard.Root>
      )}
    </Show>
  );
}

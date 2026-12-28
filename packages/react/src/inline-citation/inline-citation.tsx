"use client";

import { sourceLink } from "@culmen/core";
import type { MouseEvent } from "react";
import { classes } from "../classes.ts";
import { HoverCard, type HoverCardTriggerProps } from "../hover-card/index.ts";
import type { InlineCitationProps } from "./types.ts";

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

export function InlineCitation({ source, className, onClick, ...rest }: InlineCitationProps) {
  const link = {
    ...rest,
    className: classes("culmen-citation", className),
    onClick: (event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event);
      if (!event.defaultPrevented) reveal(event, rest.href);
    },
  };
  if (!source) return <a {...link} />;
  return (
    <HoverCard.Root>
      <HoverCard.Trigger {...(link as HoverCardTriggerProps)} />
      <HoverCard.Content>
        <span className="culmen-citation__title">{source.title}</span>
        <span className="culmen-citation__host">{sourceLink(source.url).host}</span>
        {source.quote && <q className="culmen-citation__quote">{source.quote}</q>}
      </HoverCard.Content>
    </HoverCard.Root>
  );
}

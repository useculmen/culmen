"use client";

import { sourceLink, sourcesMessages } from "@culmen/core";
import { classes } from "../classes.ts";
import { useDisclosure } from "../disclosure.ts";
import { useMessages } from "../locale/locale.tsx";
import type { SourcesProps } from "./types.ts";

export function Sources({
  sources,
  summary,
  open,
  defaultOpen,
  onOpenChange,
  onToggle,
  className,
  ...rest
}: SourcesProps) {
  const { t } = useMessages(sourcesMessages);
  const disclosure = useDisclosure({ open, defaultOpen, onOpenChange, onToggle }, true);
  return (
    <details {...rest} {...disclosure.details} className={classes("culmen-sources", className)}>
      <summary {...disclosure.summary} className="culmen-sources__summary">
        {summary ?? t("sources.summary", { count: sources.length })}
      </summary>
      <ol className="culmen-sources__list">
        {sources.map(({ id, title, url, quote }, index) => {
          const { href, host } = sourceLink(url);
          return (
            <li key={index} className="culmen-sources__item" id={id}>
              <a className="culmen-sources__link" href={href ?? undefined} rel="noreferrer">
                <span className="culmen-sources__title">{title}</span>
                <span className="culmen-sources__host">{host}</span>
              </a>
              {quote && <q className="culmen-sources__quote">{quote}</q>}
            </li>
          );
        })}
      </ol>
    </details>
  );
}

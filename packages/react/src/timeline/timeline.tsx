"use client";

import { timelineSections } from "@culmen/core/engines/time";
import { memo, useId, useMemo } from "react";
import { classes } from "../classes.ts";
import { useHydrated } from "../hydrated.ts";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import type { TimelineEvent, TimelineProps } from "./types.ts";

interface DateTextProps {
  id?: string;
  className: string;
  dateTime: string | undefined;
  text: string;
}

function DateText({ text, ...rest }: DateTextProps) {
  const isHydrated = useHydrated();
  return (
    <time key={String(isHydrated)} {...rest} suppressHydrationWarning>
      {text}
    </time>
  );
}

interface EventRowProps extends Pick<TimelineEvent, "title" | "description"> {
  tone: TimelineEvent["tone"];
  label: string | undefined;
  dateTime: string | undefined;
}

const EventRow = memo(function EventRow({
  title,
  description,
  tone = "neutral",
  label,
  dateTime,
}: EventRowProps) {
  return (
    <li className="culmen-timeline__event" data-tone={tone}>
      <span className="culmen-timeline__marker" aria-hidden="true" />
      <span className="culmen-timeline__title">{title}</span>
      {label && <DateText className="culmen-timeline__time" dateTime={dateTime} text={label} />}
      {present(description) && <span className="culmen-timeline__description">{description}</span>}
    </li>
  );
});

const withUniqueKeys = <T extends { key: string }>(sections: readonly T[]): T[] => {
  const uses = new Map<string, number>();
  return sections.map((section) => {
    const used = uses.get(section.key) ?? 0;
    uses.set(section.key, used + 1);
    return used === 0 ? section : { ...section, key: `${section.key}-${used}` };
  });
};

export function Timeline({
  groupBy = "day",
  events,
  timeZone = "UTC",
  className,
  ...rest
}: TimelineProps) {
  const { locale } = useMessages({});
  const prefix = useId();
  const sections = useMemo(
    () => withUniqueKeys(timelineSections(events, { groupBy, timeZone, locale })),
    [events, groupBy, timeZone, locale],
  );
  return (
    <div role="group" {...rest} className={classes("culmen-timeline", className)}>
      {sections.map(({ key, label, dateTime, rows }) => {
        const id = `${prefix}-${key}`;
        return (
          <div key={key} className="culmen-timeline__group">
            {label && (
              <DateText
                className="culmen-timeline__heading"
                id={id}
                dateTime={dateTime}
                text={label}
              />
            )}
            <ol
              className="culmen-timeline__events"
              role="list"
              aria-labelledby={label ? id : undefined}
            >
              {rows.map(({ event, ...time }) => (
                <EventRow
                  key={event.id}
                  title={event.title}
                  description={event.description}
                  tone={event.tone}
                  {...time}
                />
              ))}
            </ol>
          </div>
        );
      })}
    </div>
  );
}

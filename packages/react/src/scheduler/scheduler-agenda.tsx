"use client";

import { schedulerMessages } from "@culmen/core";
import {
  describeAgendaTime,
  formatAgendaDay,
  layoutAgenda,
  shownAgenda,
  type formatEvents,
  type ScheduledEvent,
} from "@culmen/core/engines/time";
import { spanIn } from "@culmen/core/engines/time-primitive";
import { repeatIcon } from "@culmen/icons";
import { memo, useId, useLayoutEffect, useRef } from "react";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useToday, type ClockProps } from "../schedule-clock.ts";
import { useKeptFocus, type ScheduleActions } from "../schedule.tsx";

type Format = ReturnType<typeof formatEvents>;

interface AgendaItemProps extends Pick<ScheduledEvent, "title" | "start" | "end"> {
  tone: ScheduledEvent["tone"] | undefined;
  row: string;
  event: string;
  startsBefore: boolean;
  endsAfter: boolean;
  isOpened: boolean;
  repeats: string | undefined;
  format: Format;
  actions: ScheduleActions;
}

const AgendaItem = memo(function AgendaItem({
  row,
  event,
  title,
  start,
  end,
  tone = "neutral",
  startsBefore,
  endsAfter,
  isOpened,
  repeats,
  format,
  actions,
}: AgendaItemProps) {
  const { t } = useMessages(schedulerMessages);
  return (
    <li className="culmen-scheduler__item">
      <button
        type="button"
        className="culmen-scheduler__event"
        data-span-id={row}
        data-tone={tone}
        aria-haspopup="dialog"
        aria-expanded={isOpened}
        onClick={({ currentTarget, nativeEvent }) =>
          actions.open(event, currentTarget, nativeEvent)
        }
      >
        <span className="culmen-scheduler__time">
          {describeAgendaTime(format, { start, end }, { startsBefore, endsAfter }, t)}
        </span>{" "}
        <span className="culmen-scheduler__title">
          {title}
          {repeats && (
            <>
              {" "}
              <Icon
                icon={repeatIcon}
                size="sm"
                className="culmen-scheduler__repeats"
                label={repeats}
              />
            </>
          )}
        </span>
      </button>
    </li>
  );
});

export function SchedulerAgenda<T extends ScheduledEvent>({
  events,
  dates,
  clock,
  format,
  opened,
  actions,
  repeatsOf,
  focusTarget,
}: {
  events: readonly T[];
  dates: readonly string[];
  clock: ClockProps;
  format: Format;
  opened: string | undefined;
  actions: ScheduleActions;
  repeatsOf: (event: T) => string | undefined;
  focusTarget: (event: string | undefined) => HTMLElement | undefined;
}) {
  const { t, locale } = useMessages(schedulerMessages);
  const prefix = useId();
  const root = useRef<HTMLDivElement>(null);
  const today = useToday(clock);
  const days = shownAgenda(layoutAgenda(events, dates, { timeZone: clock.timeZone }), today);
  const rows = days.flatMap((day) => day.rows);
  const shown = JSON.stringify(rows.map(({ id }) => id));
  const { noteFocus, noteBlur, restore } = useKeptFocus({
    element: (row) => spanIn(root.current, row),
    eventOf: (row) => rows.find(({ id }) => id === row)?.event.id,
    target: focusTarget,
  });
  useLayoutEffect(restore, [shown, restore]);
  const nothing = <p className="culmen-scheduler__empty">{t("scheduler.nothing")}</p>;

  return (
    <div
      className="culmen-scheduler__agenda"
      ref={root}
      onFocus={({ nativeEvent }) => noteFocus(nativeEvent)}
      onBlur={({ nativeEvent }) => noteBlur(nativeEvent)}
    >
      {dates.length > 0 && days.length === 0 && nothing}
      {days.map(({ date, rows: dayRows }) => {
        const id = `${prefix}-${date}`;
        const name = formatAgendaDay(date, locale);
        const isToday = date === today;
        return (
          <div key={date} className="culmen-scheduler__day">
            <time
              className="culmen-scheduler__heading"
              id={id}
              dateTime={date}
              data-today={isToday ? "" : undefined}
            >
              {isToday ? t("scheduler.todayIs", { date: name }) : name}
            </time>
            {dayRows.length === 0 ? (
              nothing
            ) : (
              <ul className="culmen-scheduler__events" role="list" aria-labelledby={id}>
                {dayRows.map(({ id: row, event, startsBefore, endsAfter }) => (
                  <AgendaItem
                    key={row}
                    row={row}
                    event={event.id}
                    title={event.title}
                    start={event.start}
                    end={event.end}
                    tone={event.tone}
                    startsBefore={startsBefore}
                    endsAfter={endsAfter}
                    isOpened={opened === event.id}
                    repeats={repeatsOf(event)}
                    format={format}
                    actions={actions}
                  />
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

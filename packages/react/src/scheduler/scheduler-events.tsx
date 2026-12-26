"use client";

import { schedulerMessages } from "@culmen/core";
import {
  dayMinutes,
  describeEvent,
  pressChange,
  type formatEvents,
  type ScheduledEvent,
} from "@culmen/core/engines/time";
import {
  moreId,
  shortestEvent,
  trackKey,
  type ScheduleLayer,
  type SchedulePlan,
  type ShownSchedule,
} from "@culmen/core/engines/time-primitive";
import { memo, type ComponentProps, type ReactNode } from "react";
import { useMessages } from "../locale/locale.tsx";
import { useMoving, type MovingStore } from "../moving.ts";
import { Part } from "../part.tsx";
import { useNow, useToday, type ClockProps } from "../schedule-clock.ts";
import {
  EventButton,
  useShown,
  useShownValue,
  type EventButtonProps,
  type SpanSource,
  type TimeHandle,
  type ScheduleActions,
} from "../schedule.tsx";

export type SchedulerSource<T extends ScheduledEvent> = SpanSource<
  T,
  ShownSchedule<T>,
  SchedulePlan<T>
>;

type Format = ReturnType<typeof formatEvents>;

interface ItemProps extends Omit<EventButtonProps, "label" | "time" | "isShort"> {
  format: Format;
  byHour: boolean;
  start: string;
  end: string;
  track: number;
  at: number;
  size: number;
  lane: number;
  lanes: number;
}

const Item = memo(function Item({
  format,
  byHour,
  start,
  end,
  track,
  at,
  size,
  lane,
  lanes,
  ...rest
}: ItemProps) {
  const { time, label } = describeEvent(
    format,
    { title: rest.title, start, end },
    { byHour, repeats: rest.repeats },
  );
  return (
    <li
      className="culmen-scheduler__item"
      style={
        {
          "--track": track,
          "--start": at,
          "--size": size,
          "--lane": lane,
          "--lanes": lanes,
        } as ComponentProps<"li">["style"]
      }
    >
      <EventButton
        {...rest}
        label={label}
        time={time}
        isShort={size * dayMinutes <= shortestEvent}
      />
    </li>
  );
});

interface MoreProps {
  handle: TimeHandle;
  actions: ScheduleActions;
  format: Format;
  date: string;
  count: number;
  track: number;
  start: number;
  size: number;
}

const More = memo(function More({
  handle,
  actions,
  format,
  date,
  count,
  track,
  start,
  size,
}: MoreProps) {
  const { t } = useMessages(schedulerMessages);
  return (
    <li
      className="culmen-scheduler__item"
      data-more=""
      style={
        { "--track": track, "--start": start, "--size": size } as ComponentProps<"li">["style"]
      }
    >
      <Part
        of={handle}
        slot="span"
        keyed={{ value: moreId(date) }}
        as="button"
        type="button"
        className="culmen-scheduler__more"
        aria-label={t("scheduler.moreOn", {
          count,
          date: format.when({ start: date, end: date }),
        })}
        onClick={({ nativeEvent }) => {
          const details = pressChange(nativeEvent);
          actions.setView("day", details);
          if (!details.canceled) actions.setDate(date, pressChange(nativeEvent));
        }}
      >
        {t("scheduler.more", { count })}
      </Part>
    </li>
  );
});

export function Events<T extends ScheduledEvent>({
  source,
  layer,
  label,
  canMove,
  opened,
  repeatsOf,
  ...shared
}: {
  source: SchedulerSource<T>;
  layer: ScheduleLayer;
  label: string;
  canMove: (event: T) => boolean;
  opened: string | undefined;
  repeatsOf: (event: T) => string | undefined;
  handle: TimeHandle;
  actions: ScheduleActions;
  format: Format;
}) {
  const shown = useShown(source);
  const byHour = layer === "timed";
  return (
    <ul className="culmen-scheduler__events" role="list" aria-label={label}>
      {shown[layer].map((id) => {
        const event = shown.eventOf(id);
        const part = shown.parts.get(id);
        const place = shown.arrangement[layer].get(id);
        if (!event || !part || !place) return null;
        return (
          <Item
            key={id}
            {...shared}
            part={id}
            event={event.id}
            title={event.title}
            tone={event.tone}
            start={event.start}
            end={event.end}
            byHour={byHour}
            isOpened={opened === event.id}
            repeats={repeatsOf(event)}
            isResizable={
              canMove(event) && !event.keepsLength && (byHour || !event.start.includes("T"))
            }
            startsBefore={part.startsBefore}
            endsAfter={part.endsAfter}
            track={place.track}
            at={place.start}
            size={place.size}
            lane={place.lane}
            lanes={place.lanes}
          />
        );
      })}
      {!byHour &&
        shown.more.map((date) => (
          <More
            key={moreId(date)}
            {...shared}
            {...source.plan.placeOfMore(date)}
            date={date}
            count={shown.arrangement.more.get(date) ?? 0}
          />
        ))}
    </ul>
  );
}

export function Viewport<T extends ScheduledEvent>({
  source,
  pinsBars,
  ...rest
}: { source: SchedulerSource<T>; pinsBars: boolean } & ComponentProps<"div">) {
  const lanes = useShownValue(source, ({ arrangement }) => (pinsBars ? arrangement.lanes : 0));
  return (
    <div
      {...rest}
      className="culmen-scheduler__viewport"
      style={{ "--culmen-scheduler-pinned-rows": lanes } as ComponentProps<"div">["style"]}
    />
  );
}

export function Bars<T extends ScheduledEvent>({
  source,
  isMonth,
  children,
}: {
  source: SchedulerSource<T>;
  isMonth: boolean;
  children: ReactNode;
}) {
  const lanes = useShownValue(source, ({ arrangement, bars, more }) =>
    isMonth || bars.length > 0 ? arrangement.lanes + (more.length > 0 ? 1 : 0) : -1,
  );
  if (lanes < 0) return null;
  return (
    <div
      className="culmen-scheduler__bars"
      style={{ "--lanes": lanes } as ComponentProps<"div">["style"]}
    >
      {children}
    </div>
  );
}

export function Drawn<T extends ScheduledEvent>({
  store,
  plan,
  layer,
}: {
  store: MovingStore;
  plan: SchedulePlan<T>;
  layer: ScheduleLayer;
}) {
  const drawn = useMoving(store, (view) => (view.drawn?.layer === layer ? view.drawn : null));
  if (!drawn) return null;
  const { track, start, size } = plan.placeOfDraw(drawn);
  return (
    <span
      className="culmen-scheduler__drawn"
      aria-hidden="true"
      style={
        { "--track": track, "--start": start, "--size": size } as ComponentProps<"span">["style"]
      }
    />
  );
}

export function Now<T extends ScheduledEvent>({
  clock,
  plan,
}: {
  clock: ClockProps;
  plan: SchedulePlan<T>;
}) {
  const place = plan.placeOfTime(useNow(clock));
  return (
    place && (
      <span
        className="culmen-scheduler__now"
        aria-hidden="true"
        style={
          { "--track": place.track, "--start": place.start } as ComponentProps<"span">["style"]
        }
      />
    )
  );
}

function MonthDates({
  days,
  month,
  clock,
}: {
  days: readonly string[];
  month: string;
  clock: ClockProps;
}) {
  const today = useToday(clock);
  return (
    <>
      {days.map((day) => (
        <span
          key={day}
          className="culmen-scheduler__date"
          aria-hidden="true"
          data-today={day === today ? "" : undefined}
          data-outside={day.slice(0, 7) === month ? undefined : ""}
        >
          {Number(day.slice(8))}
        </span>
      ))}
    </>
  );
}

const KeptWeek = memo(function WeekParts({
  handle,
  days,
  month,
  clock,
}: {
  handle: TimeHandle;
  days: readonly string[];
  month: string | undefined;
  clock: ClockProps;
}) {
  return (
    <Part
      of={handle}
      slot="track"
      keyed={{ value: trackKey("bars", days[0]!) }}
      as="div"
      className="culmen-scheduler__track"
    >
      {month !== undefined && <MonthDates days={days} month={month} clock={clock} />}
    </Part>
  );
});

export function Week(props: ComponentProps<typeof KeptWeek>) {
  return <KeptWeek {...props} />;
}

const KeptDay = memo(function DayParts({ handle, date }: { handle: TimeHandle; date: string }) {
  return (
    <Part
      of={handle}
      slot="track"
      keyed={{ value: trackKey("timed", date) }}
      as="div"
      className="culmen-scheduler__track"
    />
  );
});

export function Day(props: ComponentProps<typeof KeptDay>) {
  return <KeptDay {...props} />;
}

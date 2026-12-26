"use client";

import { keepEqual, schedulerMessages } from "@culmen/core";
import {
  describeEvent,
  timelineTicks,
  unassigned,
  type formatEvents,
  type ScheduledEvent,
  type ScheduleResource,
} from "@culmen/core/engines/time";
import {
  resourceLayer,
  trackKey,
  type ResourcePlan,
  type ShownResources,
} from "@culmen/core/engines/time-primitive";
import { memo, type ComponentProps, type ReactNode } from "react";
import { useMessages } from "../locale/locale.tsx";
import { useMoving } from "../moving.ts";
import { Part } from "../part.tsx";
import { useNow, useToday, type ClockProps } from "../schedule-clock.ts";
import {
  EventButton,
  useShown,
  useShownValue,
  type EventButtonProps,
  type ScheduleActions,
  type SpanSource,
  type TimeHandle,
} from "../schedule.tsx";

export type ResourceSource<T extends ScheduledEvent> = SpanSource<
  T,
  ShownResources<T>,
  ResourcePlan<T>
>;

type Format = ReturnType<typeof formatEvents>;

interface ItemProps extends Omit<EventButtonProps, "label" | "time" | "isShort"> {
  format: Format;
  byHour: boolean;
  owner: string;
  start: string;
  end: string;
  row: number;
  above: number;
  lane: number;
  at: number;
  size: number;
}

const Item = memo(function Item({
  format,
  byHour,
  owner,
  start,
  end,
  row,
  above,
  lane,
  at,
  size,
  ...rest
}: ItemProps) {
  const { time, label } = describeEvent(
    format,
    { title: rest.title, start, end },
    { byHour, owner, repeats: rest.repeats },
  );
  return (
    <li
      className="culmen-resource-timeline__item"
      style={
        {
          "--row": row,
          "--above": above,
          "--lane": lane,
          "--start": at,
          "--size": size,
        } as ComponentProps<"li">["style"]
      }
    >
      <EventButton {...rest} label={label} time={time} isShort />
    </li>
  );
});

export function Events<T extends ScheduledEvent>({
  source,
  label,
  nameOf,
  canMove,
  opened,
  repeatsOf,
  ...shared
}: {
  source: ResourceSource<T>;
  label: string;
  nameOf: (resource: string | undefined) => string;
  canMove: (event: T) => boolean;
  opened: string | undefined;
  repeatsOf: (event: T) => string | undefined;
  handle: TimeHandle;
  actions: ScheduleActions;
  format: Format;
}) {
  const shown = useShown(source);
  const { byHour, order } = source.plan;
  return (
    <ul className="culmen-resource-timeline__events" role="list" aria-label={label}>
      {order.map((id) => {
        const event = shown.eventOf(id);
        const part = shown.parts.get(id);
        const place = shown.arrangement.places.get(id);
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
            owner={nameOf(event.resource)}
            byHour={byHour}
            isOpened={opened === event.id}
            repeats={repeatsOf(event)}
            isResizable={
              canMove(event) && !event.keepsLength && byHour === event.start.includes("T")
            }
            startsBefore={part.startsBefore}
            endsAfter={part.endsAfter}
            row={place.row}
            above={place.above}
            lane={place.lane}
            at={place.start}
            size={place.size}
          />
        );
      })}
    </ul>
  );
}

export function Root<T extends ScheduledEvent>({
  source,
  ticks,
  style,
  ...rest
}: { source: ResourceSource<T>; ticks: number } & ComponentProps<"div">) {
  const lanes = useShownValue(source, ({ arrangement }) => arrangement.lanes);
  return (
    <div
      {...rest}
      style={
        {
          ...style,
          "--culmen-resource-timeline-ticks": ticks,
          "--culmen-resource-timeline-rows": source.plan.tracks.length,
          "--culmen-resource-timeline-lanes": lanes,
        } as typeof style
      }
    />
  );
}

const useLanes = <T extends ScheduledEvent>(source: ResourceSource<T>) =>
  JSON.parse(
    useShownValue(source, ({ arrangement }) =>
      JSON.stringify(arrangement.rows.map(({ lanes }) => lanes)),
    ),
  ) as number[];

const Track = memo(function Track({
  handle,
  id,
  lanes,
}: {
  handle: TimeHandle;
  id: string;
  lanes: number;
}) {
  return (
    <Part
      of={handle}
      slot="track"
      keyed={{ value: trackKey(resourceLayer, id) }}
      as="div"
      className="culmen-resource-timeline__track"
      style={{ "--lanes": lanes } as ComponentProps<"div">["style"]}
    />
  );
});

export function Tracks<T extends ScheduledEvent>({
  source,
  handle,
}: {
  source: ResourceSource<T>;
  handle: TimeHandle;
}) {
  const lanes = useLanes(source);
  return (
    <>
      {source.plan.tracks.map((id, row) => (
        <Track key={id} handle={handle} id={id} lanes={lanes[row] ?? 1} />
      ))}
    </>
  );
}

interface NameContentProps<R extends ScheduleResource> {
  resource: R;
  content: (resource: R) => ReactNode;
}

function NameParts<R extends ScheduleResource>({ resource, content }: NameContentProps<R>) {
  return content(resource);
}

const NameContent = memo(
  NameParts,
  (last, next) =>
    last.content === next.content &&
    Object.is(keepEqual(last.resource, next.resource), last.resource),
) as typeof NameParts;

export function Names<T extends ScheduledEvent, R extends ScheduleResource>({
  source,
  label,
  resources,
  content,
}: {
  source: ResourceSource<T>;
  label: string;
  resources: ReadonlyMap<string, R>;
  content: ((resource: R) => ReactNode) | undefined;
}) {
  const { t } = useMessages(schedulerMessages);
  const lanes = useLanes(source);
  return (
    <ul className="culmen-resource-timeline__names" role="list" aria-label={label}>
      {source.plan.tracks.map((id, row) => {
        const resource = resources.get(id);
        return (
          <li
            key={id}
            className="culmen-resource-timeline__name"
            style={{ "--lanes": lanes[row] ?? 1 } as ComponentProps<"li">["style"]}
          >
            {resource ? (
              content ? (
                <NameContent resource={resource} content={content} />
              ) : (
                resource.label
              )
            ) : (
              t("scheduler.unassigned")
            )}
          </li>
        );
      })}
    </ul>
  );
}

const KeptHead = memo(function HeadParts({
  days,
  locale,
  corner,
  clock,
}: {
  days: readonly string[];
  locale: string | undefined;
  corner: string;
  clock: ClockProps;
}) {
  const today = useToday(clock);
  return (
    <div className="culmen-resource-timeline__head" aria-hidden="true">
      <span className="culmen-resource-timeline__corner">{corner}</span>
      {timelineTicks(days, locale).map(({ key, label }) => (
        <span
          key={key}
          className="culmen-resource-timeline__tick"
          data-today={key === today ? "" : undefined}
        >
          {label}
        </span>
      ))}
    </div>
  );
});

export function Head(props: ComponentProps<typeof KeptHead>) {
  return <KeptHead {...props} />;
}

export function Now<T extends ScheduledEvent>({
  clock,
  plan,
}: {
  clock: ClockProps;
  plan: ResourcePlan<T>;
}) {
  const start = plan.startOfTime(useNow(clock));
  return (
    start !== undefined && (
      <span
        className="culmen-resource-timeline__now"
        aria-hidden="true"
        style={{ "--start": start } as ComponentProps<"span">["style"]}
      />
    )
  );
}

export function Drawn<T extends ScheduledEvent>({ source }: { source: ResourceSource<T> }) {
  const drawn = useMoving(source.store, (view) =>
    view.drawn && view.drawn.track !== unassigned ? view.drawn : null,
  );
  if (!drawn) return null;
  const { row, above, start, size } = source.plan.placeOfDraw(drawn, source.plan.show(null));
  return (
    <span
      className="culmen-resource-timeline__drawn"
      aria-hidden="true"
      style={
        {
          "--row": row,
          "--above": above,
          "--start": start,
          "--size": size,
        } as ComponentProps<"span">["style"]
      }
    />
  );
}

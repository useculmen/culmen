import {
  createEffect,
  createMemo,
  createUniqueId,
  For,
  merge,
  omit,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { schedulerMessages, type ChangeDetails } from "@culmen/core";
import {
  describeEvent,
  resourceDays,
  scheduleViews,
  timelineTicks,
  unassigned,
  type ScheduledEvent,
  type ScheduleResource,
  type Weekday,
} from "@culmen/core/engines/time";
import {
  createDrawGuard,
  planResources,
  resourceLayer,
  spanOptions,
  timePrimitive,
  trackKey,
  type ResourceSlot,
} from "@culmen/core/engines/time-primitive";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { useMessages } from "../locale/locale.tsx";
import { createMoving } from "../moving.ts";
import {
  createSchedule,
  EventButton,
  sameFields,
  sameList,
  ScheduleDetails,
  ScheduleQuestion,
  ScheduleToolbar,
  useKeptFocus,
  type ScheduleProps,
} from "../schedule.tsx";

export type { ScheduleResource };

export type ResourceTimelineSlot = ResourceSlot;

export interface ResourceTimelineProps<T extends ScheduledEvent, R extends ScheduleResource>
  extends ScheduleProps<T>, Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  resources: readonly R[];
  resourceLabel?: string;
  resourceContent?: (resource: R) => JSX.Element;
  weekStartsOn?: Weekday;
  startHour?: number;
  onSlotSelect?: (slot: ResourceTimelineSlot, details: ChangeDetails) => void;
}

export function ResourceTimeline<T extends ScheduledEvent, R extends ScheduleResource>(
  props: ResourceTimelineProps<T, R>,
) {
  const { t, locale } = useMessages(schedulerMessages);
  const merged = merge({ weekStartsOn: 1 as Weekday, startHour: 8 }, props);
  const rest = omit(
    merged,
    "events",
    "defaultEvents",
    "onEventsChange",
    "resources",
    "resourceLabel",
    "resourceContent",
    "view",
    "defaultView",
    "onViewChange",
    "date",
    "defaultDate",
    "onDateChange",
    "views",
    "timeZone",
    "weekStartsOn",
    "startHour",
    "now",
    "editable",
    "repeatable",
    "onEventPress",
    "onSlotSelect",
    "toolbar",
    "children",
    "class",
  );
  const id = createUniqueId();
  const calendar = createSchedule(props, scheduleViews, (current, day) =>
    resourceDays(current, day, merged.weekStartsOn),
  );
  const { now, today, date, view, events, format, canMove, change, opened } = calendar;

  const days = createMemo(() => resourceDays(view(), date(), merged.weekStartsOn), {
    equals: sameList,
  });
  const resources = createMemo(() => new Map(props.resources.map((entry) => [entry.id, entry])));
  const plan = createMemo(() =>
    planResources(events(), {
      days: days(),
      resources: props.resources,
      timeZone: calendar.timeZone(),
    }),
  );
  const byHour = () => plan().byHour;
  const tracks = createMemo(() => plan().tracks, { equals: sameList });
  const nameOf = (track: string | undefined = unassigned) =>
    resources().get(track)?.label ?? t("scheduler.unassigned");

  const when = (event: T) => `${format().when(event)}, ${nameOf(event.resource)}`;

  const guard = createDrawGuard();
  const timeline = usePrimitive(timePrimitive, () =>
    spanOptions({
      plan: plan(),
      events: events(),
      canMove,
      change,
      landed: calendar.landed,
      beside: (part, key) => untrack(shown).arrangement.beside(part, key),
      draw:
        props.onSlotSelect && opened() === null
          ? (slot, details) => {
              if (!guard.pressClosed()) props.onSlotSelect?.(slot, details);
            }
          : undefined,
      t,
      when,
    }),
  );
  const { slot: useSlot, api } = timeline;
  const { held, moving, drawn } = createMoving(timeline.instance, events);
  const shown = createMemo(() => plan().show(moving()));
  const partIds = createMemo(() => plan().order, { equals: sameList });

  createEffect(tracks, () => api.cancel(), { defer: true });

  let viewport: HTMLDivElement | undefined;
  const firstLook = createMemo(
    () => ({ hours: byHour(), at: days().indexOf(date()) / days().length }),
    { equals: sameFields },
  );
  createEffect(firstLook, ({ hours, at }) => {
    const area = viewport?.querySelector<HTMLElement>(".culmen-resource-timeline__area");
    if (!area) return;
    const across = area.offsetWidth * (hours ? merged.startHour / 24 : Math.max(at, 0));
    viewport!.scrollTo({
      left: getComputedStyle(area).direction === "rtl" ? -across : across,
    });
  });
  createEffect(
    () => held(),
    (current) => {
      if (current?.by === "key" && !current.dropped)
        api.element(current.id)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    },
  );
  const focusTarget = (event: string | undefined) =>
    untrack(() => {
      const part = plan().focusPart(calendar.shownId(event));
      return part === undefined ? undefined : api.element(part);
    });
  const { noteFocus, noteBlur } = useKeptFocus(partIds, {
    element: api.element,
    eventOf: (part) => untrack(plan).eventOf(part)?.id,
    target: focusTarget,
  });

  const Item = (item: { part: string }) => {
    const part = createMemo(() => shown().parts.get(item.part), { equals: sameFields });
    const event = createMemo(() => shown().eventOf(item.part));
    const place = createMemo(() => shown().arrangement.places.get(item.part), {
      equals: sameFields,
    });
    const handle = useSlot("span", () => ({ value: item.part }), {
      class: "culmen-scheduler__event",
    });
    const repeats = () => event() !== undefined && calendar.seriesOf(event()!) !== undefined;
    const text = () =>
      event() &&
      describeEvent(format(), event()!, {
        byHour: byHour(),
        owner: nameOf(event()!.resource),
        repeats: repeats() ? t("scheduler.repeats") : undefined,
      });
    return (
      <Show when={event()}>
        {(current) => (
          <li
            class="culmen-resource-timeline__item"
            style={{
              "--row": place()?.row,
              "--above": place()?.above,
              "--lane": place()?.lane,
              "--start": place()?.start,
              "--size": place()?.size,
            }}
          >
            <EventButton
              handle={handle}
              event={current()}
              label={text()?.label}
              time={text()?.time}
              opened={opened() === current().id}
              short
              startsBefore={part()?.startsBefore}
              endsAfter={part()?.endsAfter}
              resizable={
                canMove(current()) &&
                !current().keepsLength &&
                byHour() === current().start.includes("T")
              }
              repeats={repeats()}
              onOpen={(target, pressed) => calendar.open(current().id, target, pressed)}
            />
          </li>
        )}
      </Show>
    );
  };

  const lanesOf = (track: string) => shown().rows.get(track)?.lanes ?? 1;

  const Track = (track: { id: string }) => {
    const slot = useSlot("track", () => ({ value: trackKey(resourceLayer, track.id) }));
    return (
      <div
        {...slot}
        class="culmen-resource-timeline__track"
        style={{ "--lanes": lanesOf(track.id) }}
      />
    );
  };
  const Name = (name: { id: string }) => {
    const resource = () => resources().get(name.id);
    const current = merge(resource) as R;
    return (
      <li class="culmen-resource-timeline__name" style={{ "--lanes": lanesOf(name.id) }}>
        <Show when={resource()} fallback={t("scheduler.unassigned")}>
          {props.resourceContent ? props.resourceContent(current) : resource()?.label}
        </Show>
      </li>
    );
  };

  const ticks = createMemo(() => timelineTicks(days(), locale()));
  const nowPlace = createMemo(() => plan().startOfTime(now()));

  return (
    <div
      role="group"
      {...rest}
      class={["culmen-resource-timeline", merged.class]}
      data-view={view()}
      style={{
        "--culmen-resource-timeline-ticks": ticks().length,
        "--culmen-resource-timeline-rows": tracks().length,
        "--culmen-resource-timeline-lanes": shown().arrangement.lanes,
      }}
    >
      <span class="culmen-scheduler__hint" id={`${id}-hint`}>
        {t("scheduler.hint")}
      </span>
      <ScheduleToolbar schedule={calendar} days={days()}>
        {props.toolbar}
      </ScheduleToolbar>
      <div
        class="culmen-resource-timeline__viewport"
        onPointerDown={guard.press}
        onFocusIn={noteFocus}
        onFocusOut={noteBlur}
        ref={(element) => {
          viewport = element;
        }}
      >
        <div class="culmen-resource-timeline__head" aria-hidden="true">
          <span class="culmen-resource-timeline__corner">
            {merged.resourceLabel ?? t("scheduler.resource")}
          </span>
          <For each={ticks()} keyed={(tick) => tick.key}>
            {(tick) => (
              <span
                class="culmen-resource-timeline__tick"
                data-today={tick().key === today() ? "" : undefined}
              >
                {tick().label}
              </span>
            )}
          </For>
        </div>
        <div class="culmen-resource-timeline__body">
          <ul
            class="culmen-resource-timeline__names"
            role="list"
            aria-label={merged.resourceLabel ?? t("scheduler.resource")}
          >
            <For each={tracks()}>{(track) => <Name id={track} />}</For>
          </ul>
          <div
            class="culmen-resource-timeline__area"
            role="application"
            aria-label={t("scheduler.events")}
            aria-describedby={events().some(canMove) ? `${id}-hint` : undefined}
          >
            <For each={tracks()}>{(track) => <Track id={track} />}</For>
            <Show when={nowPlace() !== undefined}>
              <span
                class="culmen-resource-timeline__now"
                aria-hidden="true"
                style={{ "--start": nowPlace() }}
              />
            </Show>
            <Show when={drawn()?.track !== unassigned && drawn()}>
              {(span) => {
                const place = createMemo(() => plan().placeOfDraw(span(), shown()));
                return (
                  <span
                    class="culmen-resource-timeline__drawn"
                    aria-hidden="true"
                    style={{
                      "--row": place().row,
                      "--above": place().above,
                      "--start": place().start,
                      "--size": place().size,
                    }}
                  />
                );
              }}
            </Show>
            <ul
              class="culmen-resource-timeline__events"
              role="list"
              aria-label={t("scheduler.events")}
            >
              <For each={partIds()}>{(part) => <Item part={part} />}</For>
            </ul>
          </div>
        </div>
      </div>
      <ScheduleQuestion schedule={calendar} when={when} target={focusTarget} />
      <ScheduleDetails
        schedule={calendar}
        weekStartsOn={merged.weekStartsOn}
        resources={props.resources}
        {...(merged.resourceLabel !== undefined && { resourceLabel: merged.resourceLabel })}
        returnTo={focusTarget}
        onClose={guard.close}
      >
        {props.children}
      </ScheduleDetails>
    </div>
  );
}

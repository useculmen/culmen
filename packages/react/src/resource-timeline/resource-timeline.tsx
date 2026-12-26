"use client";

import {
  resourceDays,
  scheduleViews,
  unassigned,
  type ScheduledEvent,
  type ScheduleResource,
  type ScheduleView,
} from "@culmen/core/engines/time";
import {
  createDrawGuard,
  planResources,
  spanOptions,
  timePrimitive,
} from "@culmen/core/engines/time-primitive";
import { usePrimitive } from "@ui-sdk/react/primitive";
import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { classes } from "../classes.ts";
import { useMovingStore } from "../moving.ts";
import {
  FollowFocus,
  ScheduleDetails,
  ScheduleQuestion,
  ScheduleToolbar,
  useKeptFocus,
  useSchedule,
} from "../schedule.tsx";
import { useStableHandle } from "../stable-handle.ts";
import { Drawn, Events, Head, Names, Now, Root, Tracks } from "./resource-timeline-parts.tsx";
import type { ResourceTimelineProps } from "./types.ts";

export function ResourceTimeline<T extends ScheduledEvent, R extends ScheduleResource>({
  events: givenEvents,
  defaultEvents,
  onEventsChange,
  resources,
  resourceLabel,
  resourceContent,
  view: givenView,
  defaultView,
  onViewChange,
  date: givenDate,
  defaultDate,
  onDateChange,
  views = scheduleViews,
  timeZone: givenTimeZone,
  weekStartsOn = 1,
  startHour = 8,
  now,
  editable,
  repeatable,
  onEventPress,
  onSlotSelect,
  toolbar,
  children,
  className,
  ...rest
}: ResourceTimelineProps<T, R>) {
  const hintId = useId();
  const calendar = useSchedule<T, ScheduleView>({
    events: givenEvents,
    defaultEvents,
    onEventsChange,
    view: givenView,
    defaultView,
    onViewChange,
    date: givenDate,
    defaultDate,
    onDateChange,
    timeZone: givenTimeZone,
    now,
    editable,
    repeatable,
    onEventPress,
    daysOf: (shown, day) => resourceDays(shown, day, weekStartsOn),
  });
  const { t, locale, timeZone, clock, events, date, view, format, canMove, opened, actions } =
    calendar;
  const rowsLabel = resourceLabel ?? t("scheduler.resource");
  const days = useMemo(() => resourceDays(view, date, weekStartsOn), [view, date, weekStartsOn]);
  const byId = useMemo(() => new Map(resources.map((entry) => [entry.id, entry])), [resources]);
  const plan = useMemo(
    () => planResources(events, { days, resources, timeZone }),
    [events, days, resources, timeZone],
  );
  const { byHour } = plan;
  const nameOf = (resource: string = unassigned) =>
    byId.get(resource)?.label ?? t("scheduler.unassigned");

  const when = (event: T) => `${format.when(event)}, ${nameOf(event.resource)}`;

  const viewport = useRef<HTMLDivElement>(null);
  const [guard] = useState(createDrawGuard);
  const primitive = usePrimitive(
    timePrimitive,
    spanOptions({
      plan,
      events,
      canMove,
      change: calendar.change,
      landed: calendar.landed,
      beside: (part, key) => plan.show(store.get().moving).arrangement.beside(part, key),
      draw:
        onSlotSelect && !opened
          ? (slot, details) => {
              if (!guard.pressClosed()) onSlotSelect(slot, details);
            }
          : undefined,
      t,
      when,
    }),
  );
  const handle = useStableHandle(primitive);
  const store = useMovingStore(handle.instance, events);
  const source = { store, plan, events };
  const { element } = handle.api;

  const tracks = JSON.stringify(plan.tracks);
  const heldTracks = useRef(tracks);
  useEffect(() => {
    if (heldTracks.current === tracks) return;
    heldTracks.current = tracks;
    handle.api.cancel();
  }, [handle, tracks]);

  const focusTarget = (event: string | undefined) => {
    const part = plan.focusPart(calendar.shownId(event));
    return part === undefined ? undefined : element(part);
  };
  const kept = useKeptFocus({
    element,
    eventOf: (part) => plan.eventOf(part)?.id,
    target: focusTarget,
  });

  const showStart = useEffectEvent((hours: boolean, at: number) => {
    const area = viewport.current?.querySelector<HTMLElement>(".culmen-resource-timeline__area");
    if (!area) return;
    const across = area.offsetWidth * (hours ? startHour / 24 : Math.max(at, 0));
    viewport.current!.scrollTo({
      left: getComputedStyle(area).direction === "rtl" ? -across : across,
    });
  });
  const startDay = days.indexOf(date) / Math.max(days.length, 1);
  useLayoutEffect(() => showStart(byHour, startDay), [byHour, startDay]);

  return (
    <Root
      role="group"
      {...rest}
      source={source}
      ticks={byHour ? 24 : days.length}
      className={classes("culmen-resource-timeline", className)}
      data-view={view}
    >
      <span className="culmen-scheduler__hint" id={hintId}>
        {t("scheduler.hint")}
      </span>
      <ScheduleToolbar
        {...clock}
        view={view}
        views={views}
        date={date}
        days={days}
        actions={actions}
      >
        {toolbar}
      </ScheduleToolbar>
      <div
        className="culmen-resource-timeline__viewport"
        ref={viewport}
        onPointerDown={({ nativeEvent }) => guard.press(nativeEvent)}
        onFocus={({ nativeEvent }) => kept.noteFocus(nativeEvent)}
        onBlur={({ nativeEvent }) => kept.noteBlur(nativeEvent)}
      >
        <Head days={days} locale={locale} corner={rowsLabel} clock={clock} />
        <div className="culmen-resource-timeline__body">
          <Names source={source} label={rowsLabel} resources={byId} content={resourceContent} />
          <div
            className="culmen-resource-timeline__area"
            role="application"
            aria-label={t("scheduler.events")}
            aria-describedby={events.some(canMove) ? hintId : undefined}
          >
            <Tracks source={source} handle={handle} />
            <Now clock={clock} plan={plan} />
            <Drawn source={source} />
            <Events
              source={source}
              label={t("scheduler.events")}
              nameOf={nameOf}
              canMove={canMove}
              opened={opened?.event}
              repeatsOf={calendar.repeatsOf}
              handle={handle}
              actions={actions}
              format={format}
            />
          </div>
        </div>
      </div>
      <FollowFocus
        store={store}
        shown={JSON.stringify(plan.order)}
        element={element}
        onPartsChange={kept.restore}
      />
      <ScheduleQuestion schedule={calendar} when={when} target={focusTarget} />
      <ScheduleDetails
        schedule={calendar}
        weekStartsOn={weekStartsOn}
        resources={resources}
        resourceLabel={resourceLabel}
        returnTo={focusTarget}
        onClose={guard.close}
      >
        {children}
      </ScheduleDetails>
    </Root>
  );
}

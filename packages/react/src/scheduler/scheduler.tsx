"use client";

import { formatHours, readTime, shownWeeks, type ScheduledEvent } from "@culmen/core/engines/time";
import {
  createDrawGuard,
  planSchedule,
  spanOptions,
  timePrimitive,
} from "@culmen/core/engines/time-primitive";
import { usePrimitive } from "@ui-sdk/react/primitive";
import {
  memo,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import { classes } from "../classes.ts";
import { useMovingStore } from "../moving.ts";
import { useToday, type ClockProps } from "../schedule-clock.ts";
import {
  FollowFocus,
  ScheduleDetails,
  ScheduleToolbar,
  useKeptFocus,
  useSchedule,
  useShownValue,
} from "../schedule.tsx";
import { useStableHandle } from "../stable-handle.ts";
import {
  Bars,
  Day,
  Drawn,
  Events,
  Now,
  Viewport,
  Week,
  type SchedulerSource,
} from "./scheduler-events.tsx";
import type { SchedulerProps } from "./types.ts";

const noDays: readonly string[] = [];

const Head = memo(function Head({
  days,
  locale,
  isMonth,
  clock,
}: {
  days: readonly string[] | undefined;
  locale: string | undefined;
  isMonth: boolean;
  clock: ClockProps;
}) {
  const today = useToday(clock);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  return (
    <div className="culmen-scheduler__head" aria-hidden="true">
      {days?.map((day) => (
        <span
          key={day}
          className="culmen-scheduler__weekday"
          data-today={day === today && !isMonth ? "" : undefined}
        >
          {weekday.format(readTime(day))}
          {!isMonth && (
            <>
              {" "}
              <span className="culmen-scheduler__date">{Number(day.slice(8))}</span>
            </>
          )}
        </span>
      ))}
    </div>
  );
});

const Hours = memo(function Hours({ locale }: { locale: string | undefined }) {
  return (
    <div className="culmen-scheduler__hours" aria-hidden="true">
      {formatHours(locale).map((hour) => (
        <span key={hour} className="culmen-scheduler__hour">
          {hour}
        </span>
      ))}
    </div>
  );
});

function Follow<T extends ScheduledEvent>({
  source,
  ...rest
}: { source: SchedulerSource<T> } & Omit<ComponentProps<typeof FollowFocus>, "store" | "shown">) {
  const shown = useShownValue(source, ({ bars, timed, more }) =>
    JSON.stringify([bars, timed, more]),
  );
  return <FollowFocus {...rest} store={source.store} shown={shown} />;
}

export function Scheduler<T extends ScheduledEvent>({
  events: givenEvents,
  defaultEvents,
  onEventsChange,
  view: givenView,
  defaultView,
  onViewChange,
  date: givenDate,
  defaultDate,
  onDateChange,
  views,
  timeZone: givenTimeZone,
  weekStartsOn = 1,
  startHour = 8,
  now,
  editable,
  onEventPress,
  onSlotSelect,
  toolbar,
  children,
  className,
  style,
  ...rest
}: SchedulerProps<T>) {
  const hintId = useId();
  const calendar = useSchedule({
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
    onEventPress,
  });
  const { t, locale, timeZone, clock, events, date, view, format, canMove, opened, actions } =
    calendar;
  const isMonth = view === "month";
  const weeks = useMemo(() => shownWeeks(view, date, weekStartsOn), [view, date, weekStartsOn]);
  const plan = useMemo(
    () => planSchedule(events, { view, weeks, timeZone }),
    [events, view, weeks, timeZone],
  );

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
      when: format.when,
    }),
  );
  const handle = useStableHandle(primitive);
  const store = useMovingStore(handle.instance, events);
  const source = { store, plan, events };
  const { element } = handle.api;

  const focusTarget = (event: string | undefined) => {
    const part = plan.focusPart(plan.show(store.get().moving), event);
    return (
      (part === undefined ? undefined : element(part)) ??
      viewport.current?.parentElement?.querySelector<HTMLElement>(
        ".culmen-scheduler__steps button",
      ) ??
      undefined
    );
  };
  const kept = useKeptFocus({
    element,
    eventOf: (part) => plan.show(store.get().moving).parts.get(part)?.event,
    target: focusTarget,
  });

  const showStart = useEffectEvent(() => {
    const times = viewport.current?.querySelector<HTMLElement>(".culmen-scheduler__times");
    if (times) viewport.current!.scrollTop = times.offsetHeight * (startHour / 24);
  });
  useLayoutEffect(() => {
    if (!isMonth) showStart();
  }, [isMonth]);

  const shared = { source, canMove, opened: opened?.event, handle, actions, format };
  return (
    <div
      role="group"
      {...rest}
      className={classes("culmen-scheduler", className)}
      data-view={view}
      style={{ ...style, "--culmen-scheduler-days": weeks[0]?.length } as typeof style}
    >
      <span className="culmen-scheduler__hint" id={hintId}>
        {t("scheduler.hint")}
      </span>
      <ScheduleToolbar
        {...clock}
        view={view}
        views={views}
        date={date}
        days={weeks[0] ?? noDays}
        actions={actions}
      >
        {toolbar}
      </ScheduleToolbar>
      <Viewport
        source={source}
        pinsBars={!isMonth}
        role="application"
        aria-label={t("scheduler.events")}
        aria-describedby={events.some(canMove) ? hintId : undefined}
        ref={viewport}
        onPointerDown={({ nativeEvent }) => guard.press(nativeEvent)}
        onFocus={({ nativeEvent }) => kept.noteFocus(nativeEvent)}
        onBlur={({ nativeEvent }) => kept.noteBlur(nativeEvent)}
      >
        <Head days={weeks[0]} locale={locale} isMonth={isMonth} clock={clock} />
        <Bars source={source} isMonth={isMonth}>
          {!isMonth && (
            <span className="culmen-scheduler__label" aria-hidden="true">
              {t("scheduler.allDay")}
            </span>
          )}
          <div className="culmen-scheduler__days">
            {weeks.map((days) => (
              <Week
                key={days[0]}
                handle={handle}
                days={days}
                month={isMonth ? date.slice(0, 7) : undefined}
                clock={clock}
              />
            ))}
            <Drawn store={store} plan={plan} layer="bars" />
            <Events
              {...shared}
              layer="bars"
              label={t(isMonth ? "scheduler.events" : "scheduler.allDay")}
            />
          </div>
        </Bars>
        {!isMonth && (
          <div className="culmen-scheduler__times">
            <Hours locale={locale} />
            <div className="culmen-scheduler__days">
              {plan.dates.map((day) => (
                <Day key={day} handle={handle} date={day} />
              ))}
              <Now clock={clock} plan={plan} />
              <Drawn store={store} plan={plan} layer="timed" />
              <Events {...shared} layer="timed" label={t("scheduler.events")} />
            </div>
          </div>
        )}
      </Viewport>
      <Follow source={source} element={element} onPartsChange={kept.restore} />
      <ScheduleDetails schedule={calendar} returnTo={focusTarget} onClose={guard.close}>
        {children}
      </ScheduleDetails>
    </div>
  );
}

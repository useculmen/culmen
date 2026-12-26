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
  agendaDates,
  dayMinutes,
  describeEvent,
  formatHours,
  pressChange,
  readTime,
  schedulerViews,
  shownWeeks,
  type ScheduleChangeDetails,
  type ScheduledEvent,
  type SchedulerView,
  type ScheduleView,
  type Weekday,
} from "@culmen/core/engines/time";
import {
  createDrawGuard,
  moreId,
  planSchedule,
  shortestEvent,
  spanIn,
  spanOptions,
  timePrimitive,
  trackKey,
  type ScheduleLayer,
  type ScheduleSlot,
} from "@culmen/core/engines/time-primitive";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { useMessages } from "../locale/locale.tsx";
import { createMoving } from "../moving.ts";
import { SchedulerAgenda } from "./scheduler-agenda.tsx";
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

export type { ScheduleChangeDetails, ScheduledEvent, SchedulerView, ScheduleView };

export type SchedulerSlot = ScheduleSlot;

export interface SchedulerProps<T extends ScheduledEvent>
  extends ScheduleProps<T, SchedulerView>, Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  weekStartsOn?: Weekday;
  startHour?: number;
  agendaDays?: number;
  onSlotSelect?: (slot: SchedulerSlot, details: ChangeDetails) => void;
}

export function Scheduler<T extends ScheduledEvent>(props: SchedulerProps<T>) {
  const { t, locale } = useMessages(schedulerMessages);
  const merged = merge(
    {
      weekStartsOn: 1 as Weekday,
      startHour: 8,
    },
    props,
  );
  const rest = omit(
    merged,
    "events",
    "defaultEvents",
    "onEventsChange",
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
    "agendaDays",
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
  const calendar = createSchedule(props, schedulerViews, (current, day) =>
    current === "agenda"
      ? agendaDates(day, props.agendaDays)
      : shownWeeks(current, day, merged.weekStartsOn).flat(),
  );
  const { now, today, date, view, events, format, canMove, change, opened } = calendar;

  const grid = createMemo((): ScheduleView | undefined => {
    const current = view();
    return current === "agenda" ? undefined : current;
  });
  const weeks = createMemo(() => {
    const current = grid();
    return current ? shownWeeks(current, date(), merged.weekStartsOn) : [];
  });
  const agendaDays = createMemo(() => agendaDates(date(), props.agendaDays), { equals: sameList });
  const plan = createMemo(() =>
    planSchedule(events(), {
      view: grid() ?? "day",
      weeks: weeks(),
      timeZone: calendar.timeZone(),
    }),
  );

  const guard = createDrawGuard();
  const schedule = usePrimitive(timePrimitive, () =>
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
      when: (event) => format().when(event),
    }),
  );
  const { slot: useSlot, api } = schedule;
  const { held, moving, drawn } = createMoving(schedule.instance, events);
  const shown = createMemo(() => plan().show(moving()));
  const arrangement = () => shown().arrangement;
  const barIds = createMemo(() => shown().bars, { equals: sameList });
  const timedIds = createMemo(() => shown().timed, { equals: sameList });
  const moreDates = createMemo(() => shown().more, { equals: sameList });

  let root: HTMLDivElement | undefined;
  let viewport: HTMLDivElement | undefined;
  createEffect(
    () => grid() === "day" || grid() === "week",
    (timed) => {
      const times = viewport?.querySelector<HTMLElement>(".culmen-scheduler__times");
      if (timed && times) viewport!.scrollTop = times.offsetHeight * (merged.startHour / 24);
    },
  );
  createEffect(
    () => held(),
    (current) => {
      if (current?.by === "key" && !current.dropped)
        api.element(current.id)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    },
  );

  const focusTarget = (event: string | undefined) =>
    untrack(() => {
      const current = calendar.shownId(event);
      const part = plan().focusPart(shown(), current);
      const agenda = root?.querySelector(".culmen-scheduler__agenda");
      return (
        (part === undefined ? undefined : api.element(part)) ??
        spanIn(agenda, current) ??
        agenda?.querySelector<HTMLElement>("[data-span-id]") ??
        root?.querySelector<HTMLElement>(".culmen-scheduler__steps button") ??
        undefined
      );
    });
  const { noteFocus, noteBlur } = useKeptFocus(() => [barIds(), timedIds(), moreDates()], {
    element: api.element,
    eventOf: (part) => untrack(shown).parts.get(part)?.event,
    target: focusTarget,
  });

  const Item = (item: { part: string; layer: ScheduleLayer }) => {
    const part = createMemo(() => shown().parts.get(item.part), { equals: sameFields });
    const event = createMemo(() => shown().eventOf(item.part));
    const place = createMemo(() => arrangement()[item.layer].get(item.part), {
      equals: sameFields,
    });
    const handle = useSlot("span", () => ({ value: item.part }), {
      class: "culmen-scheduler__event",
    });
    const repeats = () => event() !== undefined && calendar.seriesOf(event()!) !== undefined;
    const text = () =>
      event() &&
      describeEvent(format(), event()!, {
        byHour: item.layer === "timed",
        repeats: repeats() ? t("scheduler.repeats") : undefined,
      });
    return (
      <Show when={event()}>
        {(current) => (
          <li
            class="culmen-scheduler__item"
            style={{
              "--track": place()?.track,
              "--start": place()?.start,
              "--size": place()?.size,
              "--lane": place()?.lane,
              "--lanes": place()?.lanes,
            }}
          >
            <EventButton
              handle={handle}
              event={current()}
              label={text()?.label}
              time={text()?.time}
              opened={opened() === current().id}
              short={(place()?.size ?? 1) * dayMinutes <= shortestEvent}
              startsBefore={part()?.startsBefore}
              endsAfter={part()?.endsAfter}
              resizable={
                canMove(current()) &&
                !current().keepsLength &&
                (item.layer === "timed" || !current().start.includes("T"))
              }
              repeats={repeats()}
              onOpen={(target, pressed) => calendar.open(current().id, target, pressed)}
            />
          </li>
        )}
      </Show>
    );
  };

  const More = (more: { date: string }) => {
    const button = useSlot("span", () => ({ value: moreId(more.date) }), {
      class: "culmen-scheduler__more",
    });
    const count = () => arrangement().more.get(more.date) ?? 0;
    const place = createMemo(() => plan().placeOfMore(more.date), { equals: sameFields });
    return (
      <li
        class="culmen-scheduler__item"
        data-more=""
        style={{ "--track": place().track, "--start": place().start, "--size": place().size }}
      >
        <button
          type="button"
          {...button}
          aria-label={t("scheduler.moreOn", {
            count: count(),
            date: format().when({ start: more.date, end: more.date }),
          })}
          onClick={(event) => {
            const details = pressChange(event);
            calendar.setView("day", details);
            if (!details.canceled) calendar.setDate(more.date, pressChange(event));
          }}
        >
          {t("scheduler.more", { count: count() })}
        </button>
      </li>
    );
  };

  const Drawn = (area: { layer: ScheduleLayer }) => (
    <Show when={drawn()?.layer === area.layer && drawn()}>
      {(span) => (
        <span
          class="culmen-scheduler__drawn"
          aria-hidden="true"
          style={{
            "--track": plan().placeOfDraw(span()).track,
            "--start": plan().placeOfDraw(span()).start,
            "--size": plan().placeOfDraw(span()).size,
          }}
        />
      )}
    </Show>
  );

  const Track = (track: { layer: ScheduleLayer; value: string; children?: JSX.Element }) => {
    const slot = useSlot("track", () => ({ value: trackKey(track.layer, track.value) }));
    return (
      <div {...slot} class="culmen-scheduler__track">
        {track.children}
      </div>
    );
  };

  const weekday = createMemo(
    () => new Intl.DateTimeFormat(locale(), { weekday: "short", timeZone: "UTC" }),
  );
  const hours = createMemo(() => formatHours(locale()));
  const nowPlace = createMemo(() => plan().placeOfTime(now()));

  return (
    <div
      role="group"
      {...rest}
      ref={[
        (element: HTMLDivElement) => {
          root = element;
        },
        props.ref,
      ]}
      class={["culmen-scheduler", merged.class]}
      data-view={view()}
      style={{ "--culmen-scheduler-days": weeks()[0]?.length }}
    >
      <Show when={grid()}>
        <span class="culmen-scheduler__hint" id={`${id}-hint`}>
          {t("scheduler.hint")}
        </span>
      </Show>
      <ScheduleToolbar schedule={calendar} days={grid() ? (weeks()[0] ?? [date()]) : agendaDays()}>
        {props.toolbar}
      </ScheduleToolbar>
      <Show
        when={grid()}
        fallback={
          <SchedulerAgenda
            events={events()}
            dates={agendaDays()}
            timeZone={calendar.timeZone()}
            today={today()}
            format={format()}
            opened={opened()}
            repeats={(event) => calendar.seriesOf(event) !== undefined}
            focusTarget={focusTarget}
            onOpen={calendar.open}
          />
        }
      >
        <div
          class="culmen-scheduler__viewport"
          role="application"
          aria-label={t("scheduler.events")}
          aria-describedby={events().some(canMove) ? `${id}-hint` : undefined}
          style={{ "--culmen-scheduler-pinned-rows": view() === "month" ? 0 : arrangement().lanes }}
          onPointerDown={guard.press}
          onFocusIn={noteFocus}
          onFocusOut={noteBlur}
          ref={(element) => {
            viewport = element;
          }}
        >
          <div class="culmen-scheduler__head" aria-hidden="true">
            <For each={weeks()[0]}>
              {(day) => (
                <span
                  class="culmen-scheduler__weekday"
                  data-today={day === today() && view() !== "month" ? "" : undefined}
                >
                  {weekday().format(readTime(day))}
                  <Show when={view() !== "month"}>
                    {" "}
                    <span class="culmen-scheduler__date">{Number(day.slice(8))}</span>
                  </Show>
                </span>
              )}
            </For>
          </div>
          <Show when={view() === "month" || barIds().length > 0}>
            <div
              class="culmen-scheduler__bars"
              style={{ "--lanes": arrangement().lanes + (moreDates().length > 0 ? 1 : 0) }}
            >
              <Show when={view() !== "month"}>
                <span class="culmen-scheduler__label" aria-hidden="true">
                  {t("scheduler.allDay")}
                </span>
              </Show>
              <div class="culmen-scheduler__days">
                <For each={weeks()} keyed={(week) => week[0]!}>
                  {(week) => (
                    <Track layer="bars" value={week()[0]!}>
                      <Show when={view() === "month"}>
                        <For each={week()}>
                          {(day) => (
                            <span
                              class="culmen-scheduler__date"
                              aria-hidden="true"
                              data-today={day === today() ? "" : undefined}
                              data-outside={day.slice(0, 7) === date().slice(0, 7) ? undefined : ""}
                            >
                              {Number(day.slice(8))}
                            </span>
                          )}
                        </For>
                      </Show>
                    </Track>
                  )}
                </For>
                <Drawn layer="bars" />
                <ul
                  class="culmen-scheduler__events"
                  role="list"
                  aria-label={t(view() === "month" ? "scheduler.events" : "scheduler.allDay")}
                >
                  <For each={barIds()}>{(part) => <Item part={part} layer="bars" />}</For>
                  <For each={moreDates()}>{(day) => <More date={day} />}</For>
                </ul>
              </div>
            </div>
          </Show>
          <Show when={view() !== "month"}>
            <div class="culmen-scheduler__times">
              <div class="culmen-scheduler__hours" aria-hidden="true">
                <For each={hours()}>
                  {(hour) => <span class="culmen-scheduler__hour">{hour}</span>}
                </For>
              </div>
              <div class="culmen-scheduler__days">
                <For each={plan().dates}>{(day) => <Track layer="timed" value={day} />}</For>
                <Show when={nowPlace()}>
                  {(place) => (
                    <span
                      class="culmen-scheduler__now"
                      aria-hidden="true"
                      style={{ "--track": place().track, "--start": place().start }}
                    />
                  )}
                </Show>
                <Drawn layer="timed" />
                <ul class="culmen-scheduler__events" role="list" aria-label={t("scheduler.events")}>
                  <For each={timedIds()}>{(part) => <Item part={part} layer="timed" />}</For>
                </ul>
              </div>
            </div>
          </Show>
        </div>
      </Show>
      <ScheduleQuestion
        schedule={calendar}
        when={(event) => format().when(event)}
        target={focusTarget}
      />
      <ScheduleDetails
        schedule={calendar}
        weekStartsOn={merged.weekStartsOn}
        returnTo={focusTarget}
        onClose={guard.close}
      >
        {props.children}
      </ScheduleDetails>
    </div>
  );
}

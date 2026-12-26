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
import { createMemo, createUniqueId, For, Show, untrack } from "solid-js";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { sameList, useKeptFocus } from "../schedule.tsx";

export function SchedulerAgenda<T extends ScheduledEvent>(props: {
  events: readonly T[];
  dates: readonly string[];
  timeZone: string;
  today: string | undefined;
  format: ReturnType<typeof formatEvents>;
  opened: string | null;
  repeats: (event: T) => boolean;
  focusTarget: (event: string | undefined) => HTMLElement | undefined;
  onOpen: (event: string, target: HTMLElement, pressed: MouseEvent) => void;
}) {
  const { t, locale } = useMessages(schedulerMessages);
  const prefix = createUniqueId();
  const days = createMemo(() =>
    shownAgenda(layoutAgenda(props.events, props.dates, { timeZone: props.timeZone }), props.today),
  );
  const rows = createMemo(() => days().flatMap((day) => day.rows));
  const rowIds = createMemo(() => rows().map(({ id }) => id), { equals: sameList });

  let root: HTMLDivElement | undefined;
  const { noteFocus, noteBlur } = useKeptFocus(rowIds, {
    element: (row) => spanIn(root, row),
    eventOf: (row) => untrack(rows).find(({ id }) => id === row)?.event.id,
    target: (event) => props.focusTarget(event),
  });

  return (
    <div
      class="culmen-scheduler__agenda"
      onFocusIn={noteFocus}
      onFocusOut={noteBlur}
      ref={(element) => {
        root = element;
      }}
    >
      <For
        each={days()}
        keyed={(day) => day.date}
        fallback={<p class="culmen-scheduler__empty">{t("scheduler.nothing")}</p>}
      >
        {(day) => {
          const date = untrack(() => day().date);
          const id = `${prefix}-${date}`;
          const name = () => formatAgendaDay(date, locale());
          const isToday = () => date === props.today;
          return (
            <div class="culmen-scheduler__day">
              <time
                class="culmen-scheduler__heading"
                id={id}
                datetime={date}
                data-today={isToday() ? "" : undefined}
              >
                {isToday() ? t("scheduler.todayIs", { date: name() }) : name()}
              </time>
              <Show
                when={day().rows.length > 0}
                fallback={<p class="culmen-scheduler__empty">{t("scheduler.nothing")}</p>}
              >
                <ul class="culmen-scheduler__events" role="list" aria-labelledby={id}>
                  <For each={day().rows} keyed={(row) => row.id}>
                    {(row) => (
                      <li class="culmen-scheduler__item">
                        <button
                          type="button"
                          class="culmen-scheduler__event"
                          data-span-id={row().id}
                          data-tone={row().event.tone ?? "neutral"}
                          aria-haspopup="dialog"
                          aria-expanded={props.opened === row().event.id ? "true" : "false"}
                          onClick={(pressed) =>
                            props.onOpen(row().event.id, pressed.currentTarget, pressed)
                          }
                        >
                          <span class="culmen-scheduler__time">
                            {describeAgendaTime(props.format, row().event, row(), t)}
                          </span>{" "}
                          <span class="culmen-scheduler__title">
                            {row().event.title}
                            <Show when={props.repeats(row().event)}>
                              {" "}
                              <Icon
                                icon={repeatIcon}
                                size="sm"
                                class="culmen-scheduler__repeats"
                                label={t("scheduler.repeats")}
                              />
                            </Show>
                          </span>
                        </button>
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
            </div>
          );
        }}
      </For>
    </div>
  );
}

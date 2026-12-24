import { schedulerMessages } from "@culmen/core";
import {
  clockOf,
  eventSpan,
  readTime,
  timeAtMinute,
  type EventMoveRequest,
  type ScheduledEvent,
  type ScheduleResource,
} from "@culmen/core/engines/time";
import { createPopoverController } from "@ui-sdk/core/popover";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, Show } from "solid-js";
import { Button } from "../button/button.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldPress } from "../moving.ts";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Popover } from "../popover/popover.tsx";
import { TimeField } from "../time-field/time-field.tsx";

export interface SchedulerEditorProps {
  event: ScheduledEvent;
  when: string;
  anchor: HTMLElement;
  returnTo: () => HTMLElement | undefined;
  timeZone: string;
  editable: boolean;
  resources?: readonly ScheduleResource[] | undefined;
  resourceLabel?: string | undefined;
  onMove: (request: EventMoveRequest, event: Event) => "moved" | "same" | "refused" | "asks";
  onClose: (event: Event | undefined) => void;
  children?: (close: () => void) => JSX.Element;
}

type FieldName = "resource" | "start" | "startTime" | "end" | "endTime";

export function SchedulerEditor(props: SchedulerEditorProps) {
  const { t, locale } = useMessages(schedulerMessages);
  const controller = createPopoverController();
  createEffect(
    () => props.anchor,
    () => {
      void controller.open();
    },
  );
  const stored = () => {
    const span = eventSpan(props.event, { timeZone: props.timeZone });
    if (!span) return undefined;
    const start = clockOf(span.start, { timeZone: props.timeZone });
    const end = clockOf(span.end, { timeZone: props.timeZone });
    const clock = ({ date, minute }: typeof start) => timeAtMinute(date, minute).slice(11);
    return {
      allDay: span.allDay,
      start: start.date,
      startTime: clock(start),
      end: span.allDay ? props.event.end : end.date,
      endTime: clock(end),
    };
  };
  const [edited, setEdited] = createSignal<Partial<Record<FieldName, string>>>({});
  const fields = createMemo(() => {
    const times = stored();
    return times && { ...times, ...edited() };
  });
  const language = () => {
    const known = locale();
    return known === undefined ? {} : { locale: known };
  };
  const [problem, setProblem] = createSignal<"order" | "refused" | null>(null);
  const set = (name: FieldName) => (value: string | null) => {
    if (value === null) return;
    setProblem(null);
    setEdited((current) => ({ ...current, [name]: value }));
  };
  const owner = () => {
    const chosen = [edited().resource, props.event.resource];
    return chosen.find((entry) => props.resources?.some(({ id }) => id === entry)) ?? "";
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const next = fields();
    if (!next) return;
    const changed = edited();
    const start =
      changed.start === undefined && changed.startTime === undefined
        ? props.event.start
        : next.allDay
          ? next.start
          : `${next.start}T${next.startTime}`;
    const end =
      changed.end === undefined && changed.endTime === undefined
        ? props.event.end
        : next.allDay
          ? next.end
          : `${next.end}T${next.endTime}`;
    const zone = { timeZone: props.timeZone };
    const length = (readTime(end, zone) ?? 0) - (readTime(start, zone) ?? 0);
    if (!props.event.keepsLength && (next.allDay ? length < 0 : length <= 0)) {
      setProblem("order");
      return;
    }
    const request = {
      event: props.event.id,
      start,
      ...(!props.event.keepsLength && { end }),
      ...(owner() !== props.event.resource && owner() !== "" && { resource: owner() }),
    };
    if (props.onMove(request, event) === "refused") {
      setProblem("refused");
      return;
    }
    void controller.close();
  };
  return (
    <Popover.Root
      controller={controller}
      onOpenChange={(open, { event }) => !open && props.onClose(event)}
    >
      <Popover.Content
        class="culmen-scheduler__editor"
        onKeyDown={ignoreHeldPress}
        anchor={props.anchor}
        finalFocus={() => (props.anchor.isConnected ? props.anchor : (props.returnTo() ?? null))}
      >
        <Popover.Title>{props.event.title}</Popover.Title>
        <Popover.Description>{props.when}</Popover.Description>
        {props.children?.(() => void controller.close())}
        <Show when={props.editable && fields()}>
          {(shown) => (
            <form class="culmen-scheduler__form" onSubmit={submit}>
              <Show when={props.resources}>
                {(resources) => (
                  <NativeSelect
                    class="culmen-scheduler__resource"
                    size="sm"
                    label={props.resourceLabel ?? t("scheduler.resource")}
                    items={resources().map(({ id, label }) => ({ value: id, label }))}
                    {...(owner() === "" && { placeholder: t("scheduler.unassigned") })}
                    value={owner()}
                    onValueChange={set("resource")}
                  />
                )}
              </Show>
              <DatePicker
                size="sm"
                label={t("scheduler.startDate")}
                {...language()}
                value={shown().start}
                invalid={props.event.keepsLength === true && problem() !== null}
                error={
                  props.event.keepsLength && problem() ? t(`scheduler.${problem()!}`) : undefined
                }
                onValueChange={set("start")}
              />
              <Show when={!shown().allDay}>
                <TimeField
                  size="sm"
                  label={t("scheduler.startTime")}
                  value={shown().startTime}
                  onValueChange={set("startTime")}
                />
              </Show>
              <Show when={!props.event.keepsLength}>
                <DatePicker
                  size="sm"
                  label={t("scheduler.endDate")}
                  {...language()}
                  value={shown().end}
                  invalid={problem() !== null}
                  error={problem() ? t(`scheduler.${problem()!}`) : undefined}
                  onValueChange={set("end")}
                />
                <Show when={!shown().allDay}>
                  <TimeField
                    size="sm"
                    label={t("scheduler.endTime")}
                    value={shown().endTime}
                    invalid={problem() !== null}
                    onValueChange={set("endTime")}
                  />
                </Show>
              </Show>
              <Button type="submit" size="sm">
                {t("scheduler.save")}
              </Button>
            </form>
          )}
        </Show>
      </Popover.Content>
    </Popover.Root>
  );
}

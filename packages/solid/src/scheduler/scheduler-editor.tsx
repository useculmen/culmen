import { repeatMessages, schedulerMessages } from "@culmen/core";
import {
  describeRepeat,
  eventFields,
  eventOwner,
  readEventForm,
  readRepeat,
  repeatClock,
  repeatInForm,
  type EventEdits,
  type EventField,
  type EventMoveRequest,
  type ScheduledEvent,
  type ScheduleResource,
  type Weekday,
} from "@culmen/core/engines/time";
import { createPopoverController } from "@ui-sdk/core/popover";
import { Dynamic, type JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, Show } from "solid-js";
import { Button } from "../button/button.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldPress } from "../moving.ts";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Popover } from "../popover/popover.tsx";
import type { RepeatField } from "../repeat-field/repeat-field.tsx";
import { TimeField } from "../time-field/time-field.tsx";

export interface SchedulerEditorProps {
  event: ScheduledEvent;
  when: string;
  anchor: HTMLElement;
  returnTo: (anchor: HTMLElement) => HTMLElement | undefined;
  timeZone: string;
  editable: boolean;
  series?: ScheduledEvent | undefined;
  RepeatField?: typeof RepeatField | null | undefined;
  weekStartsOn: Weekday;
  resources?: readonly ScheduleResource[] | undefined;
  resourceLabel?: string | undefined;
  onMove: (request: EventMoveRequest, event: Event) => "moved" | "same" | "refused" | "asks";
  onClose: (event: Event | undefined) => void;
  children?: (close: () => void) => JSX.Element;
}

export function SchedulerEditor(props: SchedulerEditorProps) {
  const { t, locale } = useMessages(schedulerMessages);
  const { t: words } = useMessages(repeatMessages);
  const controller = createPopoverController();
  createEffect(
    () => props.anchor,
    () => {
      void controller.open();
    },
  );
  const [edited, setEdited] = createSignal<EventEdits>({});
  const zone = () => ({ timeZone: props.timeZone });
  const fields = createMemo(() => eventFields(props.event, edited(), zone()));
  const language = () => {
    const known = locale();
    return known === undefined ? {} : { locale: known };
  };
  const [problem, setProblem] = createSignal<"order" | "refused" | null>(null);
  const set = (name: EventField) => (value: string | null) => {
    if (value === null) return;
    setProblem(null);
    setEdited((current) => ({ ...current, [name]: value }));
  };
  const repeat = createMemo(() => repeatInForm(props.event, props.series, edited(), zone()));
  const rule = () => {
    if (!props.series || (props.editable && props.RepeatField)) return undefined;
    const read = props.event.repeat === undefined ? readRepeat(props.series.repeat!) : undefined;
    return read
      ? describeRepeat(read, words, { ...language(), ...repeatClock(props.series, zone()) })
      : t("scheduler.repeatUnknown");
  };
  const owner = () => eventOwner(props.event, edited(), props.resources);
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const request = readEventForm(props.event, edited(), owner(), zone());
    if (!request) return;
    if (request === "order") {
      setProblem("order");
      return;
    }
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
        finalFocus={() => props.returnTo(props.anchor) ?? null}
      >
        <Popover.Title>{props.event.title}</Popover.Title>
        <Popover.Description>{props.when}</Popover.Description>
        <Show when={rule()}>{(text) => <p class="culmen-scheduler__rule">{text()}</p>}</Show>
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
              <Show when={props.RepeatField}>
                {(Loaded) => (
                  <Dynamic
                    component={Loaded()}
                    class="culmen-scheduler__repeat"
                    size="sm"
                    label={t("scheduler.repeat")}
                    {...language()}
                    {...repeat()}
                    weekStartsOn={props.weekStartsOn}
                    onValueChange={(value: string | null) => {
                      setProblem(null);
                      setEdited((current) => ({ ...current, repeat: value }));
                    }}
                  />
                )}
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

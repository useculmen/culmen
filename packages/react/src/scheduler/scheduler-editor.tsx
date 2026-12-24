"use client";

import { schedulerMessages } from "@culmen/core";
import {
  eventFields,
  eventOwner,
  readEventForm,
  type EventChangeAnswer,
  type EventEdits,
  type EventField,
  type EventMoveRequest,
  type ScheduledEvent,
  type ScheduleResource,
} from "@culmen/core/engines/time";
import { createPopoverController } from "@ui-sdk/core/popover";
import { useEffect, useState, type ReactNode, type SubmitEvent } from "react";
import { Button } from "../button/button.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldPress } from "../moving.ts";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Content, Description, Root, Title } from "../popover/popover.tsx";
import { TimeField } from "../time-field/time-field.tsx";

export interface SchedulerEditorProps {
  event: ScheduledEvent;
  when: string;
  anchor: HTMLElement;
  returnTo: () => HTMLElement | undefined;
  timeZone: string;
  isEditable: boolean;
  resources: readonly ScheduleResource[] | undefined;
  resourceLabel: string | undefined;
  onMove: (request: EventMoveRequest, event: Event) => EventChangeAnswer;
  onClose: (event: Event | undefined) => void;
  children?: (close: () => void) => ReactNode;
}

export function SchedulerEditor({
  event,
  when,
  anchor,
  returnTo,
  timeZone,
  isEditable,
  resources,
  resourceLabel,
  onMove,
  onClose,
  children,
}: SchedulerEditorProps) {
  const { t, locale } = useMessages(schedulerMessages);
  const [controller] = useState(() => createPopoverController());
  useEffect(() => {
    let isMounted = true;
    queueMicrotask(() => {
      if (isMounted) void controller.open();
    });
    return () => {
      isMounted = false;
    };
  }, [controller]);
  const [edits, setEdits] = useState<EventEdits>({});
  const [problem, setProblem] = useState<"order" | "refused" | null>(null);
  const fields = isEditable ? eventFields(event, edits, { timeZone }) : undefined;
  const owner = eventOwner(event, edits, resources);
  const refusal = {
    invalid: problem !== null,
    error: problem ? t(`scheduler.${problem}`) : undefined,
  };
  const language = locale === undefined ? {} : { locale };
  const set = (name: EventField) => (value: string | null) => {
    if (value === null) return;
    setProblem(null);
    setEdits((current) => ({ ...current, [name]: value }));
  };
  const submit = (submitted: SubmitEvent) => {
    submitted.preventDefault();
    const request = readEventForm(event, edits, owner, { timeZone });
    if (!request) return;
    if (request === "order") setProblem("order");
    else if (onMove(request, submitted.nativeEvent) === "refused") setProblem("refused");
    else void controller.close();
  };
  return (
    <Root
      controller={controller}
      onOpenChange={(open, { event: cause }) => !open && onClose(cause)}
    >
      <Content
        className="culmen-scheduler__editor"
        onKeyDown={ignoreHeldPress}
        anchor={anchor}
        finalFocus={() => (anchor.isConnected ? anchor : (returnTo() ?? null))}
      >
        <Title>{event.title}</Title>
        <Description>{when}</Description>
        {children?.(() => void controller.close())}
        {fields && (
          <form className="culmen-scheduler__form" onSubmit={submit}>
            {resources && (
              <NativeSelect
                className="culmen-scheduler__resource"
                size="sm"
                label={resourceLabel ?? t("scheduler.resource")}
                items={resources.map(({ id, label }) => ({ value: id, label }))}
                {...(owner === "" && { placeholder: t("scheduler.unassigned") })}
                value={owner}
                onValueChange={set("resource")}
              />
            )}
            <DatePicker
              size="sm"
              label={t("scheduler.startDate")}
              {...language}
              value={fields.start}
              {...(event.keepsLength && refusal)}
              onValueChange={set("start")}
            />
            {!fields.allDay && (
              <TimeField
                size="sm"
                label={t("scheduler.startTime")}
                value={fields.startTime}
                onValueChange={set("startTime")}
              />
            )}
            {!event.keepsLength && (
              <>
                <DatePicker
                  size="sm"
                  label={t("scheduler.endDate")}
                  {...language}
                  value={fields.end}
                  {...refusal}
                  onValueChange={set("end")}
                />
                {!fields.allDay && (
                  <TimeField
                    size="sm"
                    label={t("scheduler.endTime")}
                    value={fields.endTime}
                    invalid={problem !== null}
                    onValueChange={set("endTime")}
                  />
                )}
              </>
            )}
            <Button type="submit" size="sm">
              {t("scheduler.save")}
            </Button>
          </form>
        )}
      </Content>
    </Root>
  );
}

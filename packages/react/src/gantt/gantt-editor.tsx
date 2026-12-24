"use client";

import { ganttMessages } from "@culmen/core";
import {
  dateOfDay,
  type GanttTask,
  type PlannedTask,
  type TaskMoveRequest,
} from "@culmen/core/engines/time";
import { createPopoverController } from "@ui-sdk/react/popover";
import { useEffect, useState, type ReactNode, type SubmitEvent } from "react";
import { Button } from "../button/button.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { defined } from "../defined.ts";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldPress } from "../moving.ts";
import { Content, Description, Root, Title } from "../popover/popover.tsx";

export interface GanttEditorProps {
  row: PlannedTask<GanttTask>;
  when: string;
  note: string;
  waits: readonly { id: string; label: string }[];
  onVisit: (task: string) => void;
  workday: (date: string, side: "start" | "end") => string;
  endFrom: (start: string) => string | undefined;
  anchor: HTMLElement;
  returnTo: () => HTMLElement | undefined;
  editable: boolean;
  onMove: (request: TaskMoveRequest, event: Event) => string | undefined;
  onClose: () => void;
  children?: (close: () => void) => ReactNode;
}

export function GanttEditor({
  row: { task, span, milestone, children: under },
  when,
  note,
  waits,
  onVisit,
  workday,
  endFrom,
  anchor,
  returnTo,
  editable,
  onMove,
  onClose,
  children,
}: GanttEditorProps) {
  const { t, locale } = useMessages(ganttMessages);
  const [controller] = useState(() => createPopoverController());
  const [edited, setEdited] = useState<{ start?: string; end?: string }>({});
  const [problem, setProblem] = useState<string>();
  useEffect(() => {
    let isMounted = true;
    queueMicrotask(() => {
      if (isMounted && anchor.isConnected) void controller.open();
    });
    return () => {
      isMounted = false;
    };
  }, [controller, anchor]);

  const hasEnd = !milestone && under.length === 0;
  const start = edited.start ?? (span ? dateOfDay(span.start) : "");
  const end = edited.end ?? endFrom(start) ?? (span ? dateOfDay(span.end - 1) : "");
  const set = (name: "start" | "end", value: string | null) => {
    if (value === null) return;
    setProblem(undefined);
    setEdited((current) => ({ ...current, [name]: workday(value, name) }));
  };
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (hasEnd && end < start) return setProblem(t("gantt.order"));
    const refused = onMove(
      {
        task: task.id,
        ...(edited.start !== undefined && { start: edited.start }),
        ...(hasEnd && edited.end !== undefined && { end: edited.end }),
      },
      event.nativeEvent,
    );
    if (refused !== undefined) return setProblem(refused);
    return void controller.close();
  };
  const language = defined({ locale });
  return (
    <Root controller={controller} onOpenChange={(open) => !open && onClose()}>
      <Content
        className="culmen-gantt__editor"
        onKeyDown={ignoreHeldPress}
        anchor={anchor}
        finalFocus={() => returnTo() ?? null}
      >
        <Title>{task.label}</Title>
        <Description>{span ? `${when}. ${note}` : when}</Description>
        {waits.length > 0 && (
          <div className="culmen-gantt__waits">
            <span>{t("gantt.waitsFor")}</span>
            {waits.map(({ id, label }) => (
              <Button
                key={id}
                size="sm"
                variant="outline"
                onClick={() => {
                  onVisit(id);
                  void controller.close();
                }}
              >
                {label}
              </Button>
            ))}
          </div>
        )}
        {children?.(() => void controller.close())}
        {editable && span && (
          <form className="culmen-gantt__form" onSubmit={submit}>
            <DatePicker
              {...language}
              size="sm"
              label={t(hasEnd ? "gantt.start" : "gantt.date")}
              value={start}
              invalid={!hasEnd && problem !== undefined}
              error={hasEnd ? undefined : problem}
              onValueChange={(value) => set("start", value)}
            />
            {hasEnd && (
              <DatePicker
                {...language}
                size="sm"
                label={t("gantt.end")}
                value={end}
                invalid={problem !== undefined}
                error={problem}
                onValueChange={(value) => set("end", value)}
              />
            )}
            <Button type="submit" size="sm">
              {t("gantt.save")}
            </Button>
          </form>
        )}
      </Content>
    </Root>
  );
}

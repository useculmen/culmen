import { ganttMessages } from "@culmen/core";
import {
  dateOfDay,
  type GanttTask,
  type PlannedTask,
  type TaskMoveRequest,
} from "@culmen/core/engines/time";
import { createPopoverController } from "@ui-sdk/core/popover";
import type { JSX } from "@solidjs/web";
import { createEffect, createSignal, For, Show } from "solid-js";
import { Button } from "../button/button.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldPress } from "../moving.ts";
import { Popover } from "../popover/popover.tsx";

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
  children?: (close: () => void) => JSX.Element;
}

export function GanttEditor(props: GanttEditorProps) {
  const { t, locale } = useMessages(ganttMessages);
  const controller = createPopoverController();
  createEffect(
    () => props.anchor,
    () => {
      void controller.open();
    },
  );
  const [edited, setEdited] = createSignal<{ start?: string; end?: string }>({});
  const [problem, setProblem] = createSignal<string | undefined>(undefined);
  const hasEnd = () => !props.row.milestone && props.row.children.length === 0;
  const start = () => edited().start ?? dateOfDay(props.row.span!.start);
  const end = () => edited().end ?? props.endFrom(start()) ?? dateOfDay(props.row.span!.end - 1);
  const set = (name: "start" | "end") => (value: string | null) => {
    if (value === null) return;
    setProblem(undefined);
    setEdited((current) => ({ ...current, [name]: props.workday(value, name) }));
  };
  const language = () => {
    const known = locale();
    return known === undefined ? {} : { locale: known };
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const { start: from, end: until } = edited();
    if (hasEnd() && end() < start()) return setProblem(t("gantt.order"));
    const refused = props.onMove(
      {
        task: props.row.task.id,
        ...(from !== undefined && { start: from }),
        ...(hasEnd() && until !== undefined && { end: until }),
      },
      event,
    );
    if (refused !== undefined) return setProblem(refused);
    return void controller.close();
  };
  return (
    <Popover.Root controller={controller} onOpenChange={(open) => !open && props.onClose()}>
      <Popover.Content
        class="culmen-gantt__editor"
        onKeyDown={ignoreHeldPress}
        anchor={props.anchor}
        finalFocus={() => props.returnTo() ?? null}
      >
        <Popover.Title>{props.row.task.label}</Popover.Title>
        <Popover.Description>
          {props.row.span ? `${props.when}. ${props.note}` : props.when}
        </Popover.Description>
        <Show when={props.waits.length > 0}>
          <div class="culmen-gantt__waits">
            <span>{t("gantt.waitsFor")}</span>
            <For each={props.waits} keyed={(task) => task.id}>
              {(task) => (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    props.onVisit(task().id);
                    void controller.close();
                  }}
                >
                  {task().label}
                </Button>
              )}
            </For>
          </div>
        </Show>
        {props.children?.(() => void controller.close())}
        <Show when={props.editable && props.row.span}>
          <form class="culmen-gantt__form" onSubmit={submit}>
            <DatePicker
              size="sm"
              label={t(hasEnd() ? "gantt.start" : "gantt.date")}
              {...language()}
              value={start()}
              invalid={!hasEnd() && problem() !== undefined}
              error={hasEnd() ? undefined : problem()}
              onValueChange={set("start")}
            />
            <Show when={hasEnd()}>
              <DatePicker
                size="sm"
                label={t("gantt.end")}
                {...language()}
                value={end()}
                invalid={problem() !== undefined}
                error={problem()}
                onValueChange={set("end")}
              />
            </Show>
            <Button type="submit" size="sm">
              {t("gantt.save")}
            </Button>
          </form>
        </Show>
      </Popover.Content>
    </Popover.Root>
  );
}

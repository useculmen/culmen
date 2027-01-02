import { children, createMemo, createUniqueId, For, merge, omit, Show } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import {
  checklistMessages,
  checklistProgress,
  checklistTaskLook,
  keepEqual,
  type ChecklistStatus,
} from "@culmen/core";
import { closeIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { isShown } from "../shown.ts";
import { createSpeaker } from "../speaker.ts";

export interface ChecklistTask {
  id: string;
  label: JSX.Element;
  description?: JSX.Element;
  status: ChecklistStatus;
  optional?: boolean | undefined;
  disabled?: boolean | undefined;
}

export interface ChecklistProps extends Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "title" | "children"
> {
  title: JSX.Element;
  description?: JSX.Element;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  tasks: readonly ChecklistTask[];
  children?: ((task: () => ChecklistTask) => JSX.Element) | undefined;
  onClose?: () => void;
  closeLabel?: string;
}

function Count(props: { done: number; total: number }) {
  const { t } = useMessages(checklistMessages);
  return (
    <div
      class="culmen-checklist__count"
      aria-live="polite"
      ref={createSpeaker(() => ({ level: "quiet" }))}
    >
      {t("checklist.count", { done: props.done, total: props.total })}
    </div>
  );
}

function Task(props: {
  task: ChecklistTask;
  children: ChecklistProps["children"];
  isNext: boolean;
}) {
  const { t } = useMessages(checklistMessages);
  const field = <K extends keyof ChecklistTask>(name: K) => createMemo(() => props.task[name]);
  const fields = {
    id: field("id"),
    label: field("label"),
    description: field("description"),
    status: field("status"),
    optional: field("optional"),
    disabled: field("disabled"),
  };
  const followed: ChecklistTask = {
    get id() {
      return fields.id();
    },
    get label() {
      return fields.label();
    },
    get description() {
      return fields.description();
    },
    get status() {
      return fields.status();
    },
    get optional() {
      return fields.optional();
    },
    get disabled() {
      return fields.disabled();
    },
  };
  const look = () => checklistTaskLook(props.task);
  const description = children(() => props.task.description);
  const actions = children(() => props.children?.(() => followed));
  const labelId = createUniqueId();
  return (
    <li
      class="culmen-checklist__task"
      data-status={props.task.status}
      data-next={props.isNext ? "" : undefined}
      data-disabled={props.task.disabled ? "" : undefined}
    >
      <Icon class="culmen-checklist__marker" icon={look().icon} decorative />
      <div class="culmen-checklist__content">
        <div class="culmen-checklist__text">
          <span class="culmen-checklist__label" id={isShown(actions()) ? labelId : undefined}>
            {props.task.label}
          </span>
          <span class="culmen-checklist__status">{t(look().text)}</span>
          <Show when={props.task.optional}>
            <span class="culmen-checklist__optional">{t("checklist.optional")}</span>
          </Show>
          <Show when={isShown(description())}>
            <div class="culmen-checklist__task-description">{description()}</div>
          </Show>
        </div>
        <Show when={isShown(actions())}>
          <div class="culmen-checklist__actions" role="group" aria-labelledby={labelId}>
            {actions()}
          </div>
        </Show>
      </div>
    </li>
  );
}

export function Checklist(props: ChecklistProps) {
  const { t } = useMessages(checklistMessages);
  const merged = merge({ headingLevel: 3 } as const, props);
  const rest = omit(
    merged,
    "title",
    "description",
    "headingLevel",
    "tasks",
    "children",
    "onClose",
    "closeLabel",
    "class",
  );
  const titleId = createUniqueId();
  const tasks = createMemo((before: readonly ChecklistTask[] | undefined) =>
    keepEqual(before, merged.tasks),
  );
  const progress = createMemo(() => checklistProgress(tasks()));
  const description = children(() => merged.description);
  return (
    <section
      {...rest}
      class={["culmen-checklist", merged.class]}
      data-complete={progress().isComplete ? "" : undefined}
      aria-labelledby={titleId}
    >
      <div class="culmen-checklist__header">
        <Dynamic component={`h${merged.headingLevel}`} class="culmen-checklist__title" id={titleId}>
          {merged.title}
        </Dynamic>
        <Show when={isShown(description())}>
          <div class="culmen-checklist__description">{description()}</div>
        </Show>
      </div>
      <Show when={progress().total > 0}>
        <Count done={progress().done} total={progress().total} />
        <div class="culmen-progress culmen-checklist__bar" aria-hidden="true">
          <div class="culmen-progress__track">
            <div
              class="culmen-progress__indicator"
              style={{
                "inline-size": `${Math.round((100 * progress().done) / progress().total)}%`,
              }}
            />
          </div>
        </div>
      </Show>
      <ol class="culmen-checklist__tasks">
        <For each={tasks()} keyed={(task) => task.id}>
          {(task) => (
            <Task task={task()} isNext={progress().next === task().id}>
              {merged.children}
            </Task>
          )}
        </For>
      </ol>
      <Show when={merged.onClose}>
        <IconButton
          class="culmen-checklist__close"
          size="sm"
          icon={closeIcon}
          aria-label={merged.closeLabel ?? t("checklist.close")}
          onClick={() => merged.onClose?.()}
        />
      </Show>
    </section>
  );
}

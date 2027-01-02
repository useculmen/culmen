"use client";

import { checklistMessages, checklistProgress, checklistTaskLook } from "@culmen/core";
import { closeIcon } from "@culmen/icons";
import { memo, useId, type ReactNode } from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import { useSpeaker } from "../speak.ts";
import type { ChecklistProps, ChecklistTask } from "./types.ts";

function Count({ done, total }: { done: number; total: number }) {
  const { t } = useMessages(checklistMessages);
  const speaker = useSpeaker<HTMLDivElement>(() => ({ level: "quiet" }));
  return (
    <div className="culmen-checklist__count" aria-live="polite" ref={speaker}>
      {t("checklist.count", { done, total })}
    </div>
  );
}

const Task = memo(
  ({
    label,
    description,
    status,
    optional = false,
    disabled = false,
    actions,
    isNext,
  }: Omit<ChecklistTask, "id"> & { actions: ReactNode; isNext: boolean }) => {
    const { t } = useMessages(checklistMessages);
    const labelId = useId();
    const hasActions = present(actions);
    const { icon, text } = checklistTaskLook({ status, disabled });
    return (
      <li
        className="culmen-checklist__task"
        data-status={status}
        data-next={isNext ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
      >
        <Icon className="culmen-checklist__marker" icon={icon} decorative />
        <div className="culmen-checklist__content">
          <div className="culmen-checklist__text">
            <span className="culmen-checklist__label" id={hasActions ? labelId : undefined}>
              {label}
            </span>
            <span className="culmen-checklist__status">{t(text)}</span>
            {optional && (
              <span className="culmen-checklist__optional">{t("checklist.optional")}</span>
            )}
            {present(description) && (
              <div className="culmen-checklist__task-description">{description}</div>
            )}
          </div>
          {hasActions && (
            <div className="culmen-checklist__actions" role="group" aria-labelledby={labelId}>
              {actions}
            </div>
          )}
        </div>
      </li>
    );
  },
);

export function Checklist({
  title,
  description,
  headingLevel = 3,
  tasks,
  children,
  onClose,
  closeLabel,
  className,
  ...rest
}: ChecklistProps) {
  const { t } = useMessages(checklistMessages);
  const titleId = useId();
  const { done, total, isComplete, next } = checklistProgress(tasks);
  const Heading = `h${headingLevel}` as const;
  return (
    <section
      {...rest}
      className={classes("culmen-checklist", className)}
      data-complete={isComplete ? "" : undefined}
      aria-labelledby={titleId}
    >
      <div className="culmen-checklist__header">
        <Heading className="culmen-checklist__title" id={titleId}>
          {title}
        </Heading>
        {present(description) && <div className="culmen-checklist__description">{description}</div>}
      </div>
      {total > 0 && (
        <>
          <Count done={done} total={total} />
          <div className="culmen-progress culmen-checklist__bar" aria-hidden="true">
            <div className="culmen-progress__track">
              <div
                className="culmen-progress__indicator"
                style={{ inlineSize: `${Math.round((100 * done) / total)}%` }}
              />
            </div>
          </div>
        </>
      )}
      <ol className="culmen-checklist__tasks">
        {tasks.map((task) => (
          <Task
            key={task.id}
            label={task.label}
            description={task.description}
            status={task.status}
            optional={task.optional}
            disabled={task.disabled}
            actions={children?.(task)}
            isNext={task.id === next}
          />
        ))}
      </ol>
      {onClose && (
        <IconButton
          className="culmen-checklist__close"
          size="sm"
          icon={closeIcon}
          aria-label={closeLabel ?? t("checklist.close")}
          onClick={() => onClose()}
        />
      )}
    </section>
  );
}

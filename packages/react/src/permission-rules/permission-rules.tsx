"use client";

import {
  permissionDecisions,
  permissionIcons,
  permissionRulesMessages,
  type PermissionDecision,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { closeIcon } from "@culmen/icons";
import { memo, useId, useRef, type ChangeEvent, type MouseEvent } from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useKeptCallback } from "../use-kept.ts";
import { useListFocus } from "../list-focus.ts";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import type { PermissionRulesProps } from "./types.ts";

interface RuleProps {
  id: string;
  title: string;
  description: string | undefined;
  decision: PermissionDecision;
  setBy: string | undefined;
  isFixed: boolean;
  isRemovable: boolean;
  onDecide: (id: string, event: ChangeEvent<HTMLSelectElement>) => void;
  onRemove: (id: string, event: MouseEvent) => void;
}

const Rule = memo(function Rule({
  id,
  title,
  description,
  decision,
  setBy,
  isFixed,
  isRemovable,
  onDecide,
  onRemove,
}: RuleProps) {
  const { t } = useMessages(permissionRulesMessages);
  const descriptionId = useId();
  const note = [description, setBy && t("permissionRules.setBy", { name: setBy })]
    .filter(Boolean)
    .join(" · ");
  const describedBy = note ? descriptionId : undefined;
  return (
    <li className="culmen-permission-rules__item" data-decision={decision}>
      <Icon
        className="culmen-permission-rules__icon"
        icon={permissionIcons[decision]}
        size="sm"
        decorative
      />
      <span className="culmen-permission-rules__rule">{title}</span>
      {note && (
        <span className="culmen-permission-rules__description" id={descriptionId}>
          {note}
        </span>
      )}
      {isFixed ? (
        <span className="culmen-permission-rules__fixed">{t(`permissionRules.${decision}`)}</span>
      ) : (
        <div
          className="culmen-native-select culmen-permission-rules__decision"
          data-size="sm"
          data-choices={permissionDecisions
            .map((choice) => t(`permissionRules.${choice}`))
            .join("\n")}
        >
          <select
            className="culmen-native-select__input"
            aria-label={title}
            aria-describedby={describedBy}
            value={decision}
            onChange={(event) => onDecide(id, event)}
          >
            {permissionDecisions.map((choice) => (
              <option key={choice} value={choice}>
                {t(`permissionRules.${choice}`)}
              </option>
            ))}
          </select>
        </div>
      )}
      {isRemovable && (
        <IconButton
          className="culmen-permission-rules__remove"
          aria-describedby={describedBy}
          onKeyDown={ignoreHeldEnter}
          icon={closeIcon}
          size="sm"
          aria-label={t("permissionRules.remove", { title })}
          onClick={(event) => {
            if (event.detail <= 1) onRemove(id, event);
          }}
        />
      )}
    </li>
  );
});

export function PermissionRules({
  items,
  title,
  onDecisionChange,
  onRemove,
  className,
  ...rest
}: PermissionRulesProps) {
  const { t } = useMessages(permissionRulesMessages);
  const titleId = useId();
  const heading = useRef<HTMLParagraphElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const keepFocusAfter = useListFocus(items, {
    list,
    control: "button, select",
    fallback: heading,
  });
  const decide = useKeptCallback((id: string, event: ChangeEvent<HTMLSelectElement>) =>
    onDecisionChange?.(
      id,
      event.currentTarget.value as PermissionDecision,
      changeFrom("item-press", event.nativeEvent),
    ),
  );
  const remove = useKeptCallback((id: string, event: MouseEvent) => {
    const details = changeFrom("remove-press", event.nativeEvent);
    keepFocusAfter(id, details);
    onRemove?.(id, details);
  });
  return (
    <section
      {...rest}
      className={classes("culmen-permission-rules", className)}
      aria-labelledby={titleId}
    >
      <p className="culmen-permission-rules__title" id={titleId} tabIndex={-1} ref={heading}>
        {title ?? t("permissionRules.label")}
      </p>
      {items.length > 0 ? (
        <ul className="culmen-permission-rules__list" role="list" ref={list}>
          {items.map(({ id, title: rule, description, decision, setBy }) => (
            <Rule
              key={id}
              id={id}
              title={rule}
              description={description}
              decision={decision}
              setBy={setBy}
              isFixed={!!setBy || !onDecisionChange}
              isRemovable={!!onRemove && !setBy}
              onDecide={decide}
              onRemove={remove}
            />
          ))}
        </ul>
      ) : (
        <p className="culmen-permission-rules__empty">{t("permissionRules.empty")}</p>
      )}
    </section>
  );
}

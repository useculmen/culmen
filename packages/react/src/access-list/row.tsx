"use client";

import { accessListMessages } from "@culmen/core";
import {
  accessNotes,
  canRemove,
  refusalText,
  roleChoices,
  roleLabel,
  type AccessChange,
  type AccessEntry,
  type AccessRole,
  type EntryState,
} from "@culmen/core/engines/access";
import { closeIcon } from "@culmen/icons";
import { Fragment, useId } from "react";
import { Avatar } from "../avatar/index.ts";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { ExactText } from "../hidden-text.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { Time } from "../time/time.tsx";

export interface RowProps {
  entry: AccessEntry;
  state: EntryState;
  roles: readonly AccessRole[];
  ownerRole: string | undefined;
  isOnlyOwner: boolean;
  canChange: boolean;
  isRemovable: boolean;
  canResend: boolean;
  onRequest: (entry: AccessEntry, change: AccessChange, event: Event) => void;
  onResend: (entry: AccessEntry, event: Event) => void;
}

export function Row({
  entry,
  state,
  roles,
  ownerRole,
  isOnlyOwner,
  canChange,
  isRemovable,
  canResend,
  onRequest,
  onResend,
}: RowProps) {
  const { t } = useMessages(accessListMessages);
  const id = useId();
  const { name, kind } = entry;
  const role = state.value ?? entry.role;
  const choices = canChange ? roleChoices(entry, roles, { ownerRole, isOnlyOwner }) : [];
  const notes = accessNotes(entry, isOnlyOwner, t);
  const descriptionId = notes.length > 0 ? `${id}-description` : undefined;
  const problemId = state.refusal ? `${id}-problem` : undefined;
  const describedBy = [descriptionId, problemId].filter(Boolean).join(" ") || undefined;
  return (
    <li
      className="culmen-access-list__item"
      data-kind={kind}
      aria-busy={state.isRunning ? true : undefined}
    >
      <Avatar className="culmen-access-list__avatar" name={name} src={entry.src} aria-hidden />
      <span className="culmen-access-list__name">
        <ExactText text={name} kind="prose" />
        {entry.isYou && <Badge className="culmen-access-list__you">{t("accessList.you")}</Badge>}
        {entry.isOutside && (
          <Badge className="culmen-access-list__outside" tone="warning">
            {t("accessList.outside")}
          </Badge>
        )}
      </span>
      {notes.length > 0 && (
        <span className="culmen-access-list__description" id={descriptionId}>
          {notes.map(({ before, time, after }, index) => (
            <Fragment key={index}>
              {index > 0 && " · "}
              <ExactText text={before} kind="prose" />
              {time && <Time value={time} />}
              {after}
            </Fragment>
          ))}
        </span>
      )}
      {choices.length > 0 ? (
        <div
          className="culmen-native-select culmen-access-list__role"
          data-size="sm"
          data-choices={choices.map(({ label }) => label).join("\n")}
        >
          <select
            className="culmen-native-select__input"
            aria-label={t("accessList.roleOf", { name })}
            aria-describedby={describedBy}
            value={role}
            onChange={(event) =>
              onRequest(entry, { kind: "role", role: event.currentTarget.value }, event.nativeEvent)
            }
          >
            {choices.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <span className="culmen-access-list__fixed">{roleLabel(role, roles)}</span>
      )}
      {canResend && kind === "invitation" && (
        <Button
          className="culmen-access-list__resend"
          variant="ghost"
          size="sm"
          aria-label={t("accessList.resendTo", { name })}
          onKeyDown={ignoreHeldEnter}
          onClick={(event) => {
            if (event.detail <= 1 && !state.isRunning) onResend(entry, event.nativeEvent);
          }}
        >
          {t("accessList.resend")}
        </Button>
      )}
      {isRemovable && canRemove(entry, isOnlyOwner) && (
        <IconButton
          className="culmen-access-list__remove"
          icon={closeIcon}
          size="sm"
          aria-label={t("accessList.remove", { name })}
          aria-describedby={describedBy}
          onKeyDown={ignoreHeldEnter}
          onClick={(event) => {
            if (event.detail <= 1) onRequest(entry, { kind: "remove" }, event.nativeEvent);
          }}
        />
      )}
      {state.refusal && (
        <span className="culmen-access-list__problem" id={problemId}>
          {refusalText(state.refusal, t)}
        </span>
      )}
    </li>
  );
}

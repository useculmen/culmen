"use client";

import { safeUrl } from "@culmen/core";
import {
  mostActions,
  notificationCenterMessages,
  refusalText,
  type ItemState,
  type NotificationItem,
} from "@culmen/core/engines/notifications";
import { checkIcon, circleDotIcon } from "@culmen/icons";
import type { MouseEvent } from "react";
import { WholeAvatar as Avatar } from "../avatar/avatar.tsx";
import { Button } from "../button/button.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

interface RowProps {
  item: NotificationItem;
  state: ItemState;
  clock: string | undefined;
  dateTime: string | undefined;
  canMark: boolean;
  canAct: boolean;
  onOpen: (id: string, event: MouseEvent) => void;
  onMark: (id: string, isUnread: boolean, event: MouseEvent) => void;
  onAct: (id: string, action: string, event: MouseEvent) => void;
}

export function Row({
  item: { id, title, description, href: given, by, actions = [] },
  state: { isUnread, isBusy, running, refusal },
  clock,
  dateTime,
  canMark,
  canAct,
  onOpen,
  onMark,
  onAct,
}: RowProps) {
  const { t } = useMessages(notificationCenterMessages);
  const href = safeUrl(given);
  const shown = canAct ? actions.slice(0, mostActions) : [];
  const mark = t(isUnread ? "notificationCenter.read" : "notificationCenter.keepUnread");
  const name = (
    <>
      <span className="culmen-notification-center__title">{title}</span>
      {isUnread && <VisuallyHidden>, {t("notificationCenter.unread")}</VisuallyHidden>}
    </>
  );
  return (
    <li
      className="culmen-notification-center__item"
      data-unread={isUnread ? "" : undefined}
      aria-busy={isBusy || undefined}
    >
      {isUnread && <span className="culmen-notification-center__dot" aria-hidden="true" />}
      {by?.name && (
        <Avatar
          className="culmen-notification-center__avatar"
          name={by.name}
          src={by.src}
          size="sm"
          aria-hidden="true"
        />
      )}
      <div className="culmen-notification-center__content">
        {href ? (
          <a
            className="culmen-notification-center__link"
            href={href}
            onClick={(event) => onOpen(id, event)}
            onAuxClick={(event) => {
              if (event.button === 1) onOpen(id, event);
            }}
          >
            {name}
          </a>
        ) : (
          <span className="culmen-notification-center__text">{name}</span>
        )}
        {description && (
          <span className="culmen-notification-center__description">{description}</span>
        )}
        {clock && (
          <time className="culmen-notification-center__time" dateTime={dateTime}>
            {clock}
          </time>
        )}
        {refusal && (
          <p className="culmen-notification-center__problem">{refusalText(refusal, t)}</p>
        )}
        {shown.length > 0 && (
          <div className="culmen-notification-center__actions">
            {shown.map((action) => (
              <Button
                key={action.id}
                className="culmen-notification-center__action"
                variant="outline"
                size="sm"
                aria-label={t("notificationCenter.about", { action: action.label, title })}
                loading={running === action.id}
                aria-disabled={(running !== undefined && running !== action.id) || undefined}
                onKeyDown={ignoreHeldEnter}
                onClick={(event) => onAct(id, action.id, event)}
              >
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </div>
      {canMark && (
        <IconButton
          className="culmen-notification-center__read"
          icon={isUnread ? checkIcon : circleDotIcon}
          size="sm"
          tooltip={mark}
          aria-label={t("notificationCenter.about", { action: mark, title })}
          onKeyDown={ignoreHeldEnter}
          onClick={(event) => onMark(id, !isUnread, event)}
        />
      )}
    </li>
  );
}

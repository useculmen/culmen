"use client";

import { changeHistoryMessages } from "@culmen/core";
import type { Field } from "@culmen/core/engines/form";
import {
  actorName,
  changeSentence,
  entryChanges,
  entryTime,
  isLongChange,
  moreText,
  mostChanges,
  partsOf,
  sidesOf,
  type ChangeText,
  type HistoryEntry,
} from "@culmen/core/engines/history";
import { arrowRightIcon } from "@culmen/icons";
import { useId, type MouseEvent } from "react";
import { WholeAvatar as Avatar } from "../avatar/avatar.tsx";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { Time } from "../time/time.tsx";
import type { TimeFormat } from "../time/types.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

function Values({ change, isOpen }: { change: ChangeText; isOpen: boolean }) {
  const { t } = useMessages(changeHistoryMessages);
  if (change.kind === "unknown")
    return <span className="culmen-change-history__blank">{t("changeHistory.changed")}</span>;
  if (change.kind === "words")
    return (
      <>
        {partsOf(change, isOpen).map(({ kind, text }, index) =>
          kind === "removed" ? (
            <del key={index} className="culmen-change-history__before">
              {text}
            </del>
          ) : kind === "added" ? (
            <ins key={index} className="culmen-change-history__after">
              {text}
            </ins>
          ) : (
            text
          ),
        )}
      </>
    );
  const { before, after } = sidesOf(change, isOpen);
  if (change.kind === "items")
    return (
      <>
        {before && <del className="culmen-change-history__before">{before}</del>}
        {after && <ins className="culmen-change-history__after">{after}</ins>}
      </>
    );
  const blank = <span className="culmen-change-history__blank">{t("changeHistory.blank")}</span>;
  return (
    <>
      <span className="culmen-change-history__before">{before || blank}</span>
      <Icon className="culmen-change-history__arrow" icon={arrowRightIcon} size="sm" decorative />
      <span className="culmen-change-history__after">{after || blank}</span>
    </>
  );
}

function Change({ change, isOpen }: { change: ChangeText; isOpen: boolean }) {
  const { t } = useMessages(changeHistoryMessages);
  return (
    <li
      className="culmen-change-history__change"
      data-kind={change.kind}
      data-long={isLongChange(change) ? "" : undefined}
    >
      <VisuallyHidden>{changeSentence(change, isOpen, t)}</VisuallyHidden>
      <span className="culmen-change-history__label" aria-hidden="true">
        {change.label}
      </span>
      <span className="culmen-change-history__values" aria-hidden="true">
        <Values change={change} isOpen={isOpen} />
      </span>
    </li>
  );
}

export interface EntryProps {
  entry: HistoryEntry;
  label: string | undefined;
  dateTime: string | undefined;
  fields: readonly Field[] | undefined;
  timeZone: string;
  timeFormat: TimeFormat;
  isOpen: boolean;
  isAsked: boolean;
  isBusy: boolean;
  canRestore: boolean;
  restored: string | undefined;
  problem: string | undefined;
  onToggle: (id: string, event: MouseEvent) => void;
  onRestore: (id: string) => void;
  onApproach: () => void;
}

export function Entry({
  entry,
  label,
  dateTime,
  fields,
  timeZone,
  timeFormat,
  isOpen,
  isAsked,
  isBusy,
  canRestore,
  restored,
  problem,
  onToggle,
  onRestore,
  onApproach,
}: EntryProps) {
  const { t, locale } = useMessages(changeHistoryMessages);
  const id = useId();
  const { by, summary } = entry;
  const changes = entryChanges(entry, fields, locale, timeZone);
  const shown = isOpen ? changes : changes.slice(0, mostChanges);
  const more = moreText(changes, isOpen, t);
  const time = dateTime ? entryTime(entry.time, timeZone) : undefined;
  const name = by && actorName(by, t);
  return (
    <li
      className="culmen-change-history__entry"
      data-entry={entry.id}
      aria-busy={isBusy ? "true" : undefined}
    >
      {name ? (
        <Avatar
          className="culmen-change-history__avatar"
          size="sm"
          name={name}
          src={by.src}
          aria-hidden="true"
        />
      ) : (
        <span className="culmen-change-history__marker" aria-hidden="true" />
      )}
      <p className="culmen-change-history__header" id={`${id}-header`}>
        {name ? (
          <>
            <span className="culmen-change-history__by">{name}</span>{" "}
            {by.kind === "agent" && by.name && (
              <>
                <Badge className="culmen-change-history__kind">
                  {t("changeHistory.agent")}
                </Badge>{" "}
              </>
            )}
          </>
        ) : (
          summary && (
            <>
              <span className="culmen-change-history__summary">{summary}</span>{" "}
            </>
          )
        )}
        {label &&
          (time === undefined ? (
            <span className="culmen-change-history__time">{label}</span>
          ) : (
            <Time
              className="culmen-change-history__time"
              value={time}
              format={timeFormat}
              timeZone={timeZone}
            />
          ))}
      </p>
      {canRestore && (
        <Button
          className="culmen-change-history__restore"
          id={`${id}-restore`}
          variant="ghost"
          size="sm"
          loading={isBusy}
          aria-haspopup="dialog"
          aria-expanded={isAsked}
          aria-labelledby={`${id}-restore ${id}-header`}
          onPointerEnter={onApproach}
          onFocus={onApproach}
          onKeyDown={ignoreHeldEnter}
          onClick={() => onRestore(entry.id)}
        >
          {t("changeHistory.restore")}
        </Button>
      )}
      {name && summary && <p className="culmen-change-history__summary">{summary}</p>}
      {shown.length > 0 && (
        <ul className="culmen-change-history__changes" role="list">
          {shown.map((change, index) => (
            <Change key={index} change={change} isOpen={isOpen} />
          ))}
        </ul>
      )}
      {more && (
        <Button
          className="culmen-change-history__more"
          id={`${id}-more`}
          variant="ghost"
          size="sm"
          aria-expanded={isOpen}
          aria-labelledby={`${id}-more ${id}-header`}
          onClick={(event) => onToggle(entry.id, event)}
        >
          {more}
        </Button>
      )}
      {restored && <p className="culmen-change-history__note">{restored}</p>}
      {problem && (
        <p className="culmen-change-history__note" data-problem="">
          {problem}
        </p>
      )}
    </li>
  );
}

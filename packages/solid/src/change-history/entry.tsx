import { createMemo, createUniqueId, For, Match, Show, Switch } from "solid-js";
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
  type HistoryRow,
  type HistoryTranslate,
} from "@culmen/core/engines/history";
import { arrowRightIcon } from "@culmen/icons";
import { Avatar } from "../avatar/avatar.tsx";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { ignoreHeldEnter } from "../held-enter.ts";
import { Icon } from "../icon/icon.tsx";
import { Time, type TimeFormat } from "../time/time.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

function Side(props: { text: string; blank: string }) {
  return (
    <Show
      when={props.text}
      fallback={<span class="culmen-change-history__blank">{props.blank}</span>}
    >
      {props.text}
    </Show>
  );
}

function Change(props: { change: ChangeText; isOpen: boolean; t: HistoryTranslate }) {
  const sides = () => sidesOf(props.change, props.isOpen);
  const words = () => {
    const { change } = props;
    return change.kind === "words" ? partsOf(change, props.isOpen) : undefined;
  };
  return (
    <li
      class="culmen-change-history__change"
      data-kind={props.change.kind}
      data-long={isLongChange(props.change) ? "" : undefined}
    >
      <VisuallyHidden>{changeSentence(props.change, props.isOpen, props.t)}</VisuallyHidden>
      <span class="culmen-change-history__label" aria-hidden="true">
        {props.change.label}
      </span>
      <span class="culmen-change-history__values" aria-hidden="true">
        <Switch>
          <Match when={props.change.kind === "unknown"}>
            <span class="culmen-change-history__blank">{props.t("changeHistory.changed")}</span>
          </Match>
          <Match when={words()}>
            {(parts) => (
              <For each={parts()} keyed={false}>
                {(part) => (
                  <Switch>
                    <Match when={part().kind === "removed"}>
                      <del class="culmen-change-history__before">{part().text}</del>
                    </Match>
                    <Match when={part().kind === "added"}>
                      <ins class="culmen-change-history__after">{part().text}</ins>
                    </Match>
                    <Match when={part().kind === "same"}>{part().text}</Match>
                  </Switch>
                )}
              </For>
            )}
          </Match>
          <Match when={props.change.kind === "items"}>
            <Show when={sides().before}>
              <del class="culmen-change-history__before">{sides().before}</del>
            </Show>
            <Show when={sides().after}>
              <ins class="culmen-change-history__after">{sides().after}</ins>
            </Show>
          </Match>
          <Match when={props.change.kind === "values"}>
            <span class="culmen-change-history__before">
              <Side text={sides().before} blank={props.t("changeHistory.blank")} />
            </span>
            <Icon class="culmen-change-history__arrow" icon={arrowRightIcon} size="sm" decorative />
            <span class="culmen-change-history__after">
              <Side text={sides().after} blank={props.t("changeHistory.blank")} />
            </span>
          </Match>
        </Switch>
      </span>
    </li>
  );
}

export interface EntryProps {
  row: HistoryRow;
  fields: readonly Field[] | undefined;
  timeZone: string;
  timeFormat: TimeFormat;
  locale: string | undefined;
  t: HistoryTranslate;
  isOpen: boolean;
  isAsked: boolean;
  isBusy: boolean;
  canRestore: boolean;
  restored: string | undefined;
  problem: string | undefined;
  onToggle: (event: MouseEvent) => void;
  onRestore: () => void;
  onApproach: () => void;
}

export function Entry(props: EntryProps) {
  const id = createUniqueId();
  const entry = () => props.row.event;
  const changes = createMemo(() =>
    entryChanges(entry(), props.fields, props.locale, props.timeZone),
  );
  const shown = () => (props.isOpen ? changes() : changes().slice(0, mostChanges));
  const more = () => moreText(changes(), props.isOpen, props.t);
  const time = () => (props.row.dateTime ? entryTime(entry().time, props.timeZone) : undefined);
  const name = () => {
    const { by } = entry();
    return by && actorName(by, props.t);
  };
  return (
    <li
      class="culmen-change-history__entry"
      data-entry={entry().id}
      aria-busy={props.isBusy ? "true" : undefined}
    >
      <Show
        when={name()}
        fallback={<span class="culmen-change-history__marker" aria-hidden="true" />}
      >
        {(shownName) => (
          <Avatar
            class="culmen-change-history__avatar"
            size="sm"
            name={shownName()}
            src={entry().by?.src}
            aria-hidden="true"
          />
        )}
      </Show>
      <p class="culmen-change-history__header" id={`${id}-header`}>
        <Show
          when={name()}
          fallback={
            <Show when={entry().summary}>
              <span class="culmen-change-history__summary">{entry().summary}</span>{" "}
            </Show>
          }
        >
          <span class="culmen-change-history__by">{name()}</span>{" "}
          <Show when={entry().by?.kind === "agent" && entry().by?.name}>
            <Badge class="culmen-change-history__kind">{props.t("changeHistory.agent")}</Badge>{" "}
          </Show>
        </Show>
        <Show
          when={props.row.label && time()}
          fallback={
            <Show when={props.row.label}>
              <span class="culmen-change-history__time">{props.row.label}</span>
            </Show>
          }
        >
          {(value) => (
            <Time
              class="culmen-change-history__time"
              value={value()}
              format={props.timeFormat}
              timeZone={props.timeZone}
            />
          )}
        </Show>
      </p>
      <Show when={props.canRestore}>
        <Button
          class="culmen-change-history__restore"
          id={`${id}-restore`}
          variant="ghost"
          size="sm"
          loading={props.isBusy}
          aria-haspopup="dialog"
          aria-expanded={props.isAsked ? "true" : "false"}
          aria-labelledby={`${id}-restore ${id}-header`}
          onPointerEnter={() => props.onApproach()}
          onFocusIn={() => props.onApproach()}
          onKeyDown={ignoreHeldEnter}
          onClick={() => props.onRestore()}
        >
          {props.t("changeHistory.restore")}
        </Button>
      </Show>
      <Show when={name() && entry().summary}>
        <p class="culmen-change-history__summary">{entry().summary}</p>
      </Show>
      <Show when={shown().length > 0}>
        <ul class="culmen-change-history__changes" role="list">
          <For each={shown()} keyed={false}>
            {(change) => <Change change={change()} isOpen={props.isOpen} t={props.t} />}
          </For>
        </ul>
      </Show>
      <Show when={more()}>
        <Button
          class="culmen-change-history__more"
          id={`${id}-more`}
          variant="ghost"
          size="sm"
          aria-expanded={props.isOpen ? "true" : "false"}
          aria-labelledby={`${id}-more ${id}-header`}
          onClick={(event) => props.onToggle(event)}
        >
          {more()}
        </Button>
      </Show>
      <Show when={props.restored}>
        <p class="culmen-change-history__note">{props.restored}</p>
      </Show>
      <Show when={props.problem}>
        <p class="culmen-change-history__note" data-problem="">
          {props.problem}
        </p>
      </Show>
    </li>
  );
}

import { createMemo, createUniqueId, For, Show } from "solid-js";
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
import { Avatar } from "../avatar/avatar.tsx";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { ignoreHeldEnter } from "../held-enter.ts";
import { exactText } from "../hidden-text.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Time } from "../time/time.tsx";

export interface RowProps {
  entry: AccessEntry;
  state: EntryState;
  roles: readonly AccessRole[];
  ownerRole: string | undefined;
  isOnlyOwner: boolean;
  canChange: boolean;
  canRemove: boolean;
  canResend: boolean;
  onRequest: (entry: AccessEntry, change: AccessChange, event: Event) => void;
  onResend: (entry: AccessEntry, event: Event) => void;
}

export function Row(props: RowProps) {
  const { t } = useMessages(accessListMessages);
  const descriptionId = createUniqueId();
  const problemId = createUniqueId();
  const role = createMemo(() => props.state.value ?? props.entry.role);
  const choices = createMemo(() =>
    props.canChange ? roleChoices(props.entry, props.roles, props) : [],
  );
  const notes = createMemo(() => accessNotes(props.entry, props.isOnlyOwner, t));
  const describedBy = () =>
    [notes().length > 0 && descriptionId, props.state.refusal && problemId]
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <li
      class="culmen-access-list__item"
      data-kind={props.entry.kind}
      aria-busy={props.state.isRunning ? "true" : undefined}
    >
      <Avatar
        class="culmen-access-list__avatar"
        name={props.entry.name}
        src={props.entry.src}
        aria-hidden="true"
      />
      <span class="culmen-access-list__name">
        {exactText(() => props.entry.name, "prose")}
        <Show when={props.entry.isYou}>
          <Badge class="culmen-access-list__you">{t("accessList.you")}</Badge>
        </Show>
        <Show when={props.entry.isOutside}>
          <Badge class="culmen-access-list__outside" tone="warning">
            {t("accessList.outside")}
          </Badge>
        </Show>
      </span>
      <Show when={notes().length > 0}>
        <span class="culmen-access-list__description" id={descriptionId}>
          <For each={notes()} keyed={false}>
            {(note, index) => (
              <>
                {index > 0 ? " · " : ""}
                {exactText(() => note().before, "prose")}
                <Show when={note().time}>
                  {(time) => (
                    <>
                      <Time value={time()} />
                      {note().after}
                    </>
                  )}
                </Show>
              </>
            )}
          </For>
        </span>
      </Show>
      <Show
        when={choices().length > 0}
        fallback={<span class="culmen-access-list__fixed">{roleLabel(role(), props.roles)}</span>}
      >
        <div
          class="culmen-native-select culmen-access-list__role"
          data-size="sm"
          data-choices={choices()
            .map(({ label }) => label)
            .join("\n")}
        >
          <select
            class="culmen-native-select__input"
            aria-label={t("accessList.roleOf", { name: props.entry.name })}
            aria-describedby={describedBy()}
            value={role()}
            onChange={(event) => {
              const next = event.currentTarget.value;
              event.currentTarget.value = role();
              props.onRequest(props.entry, { kind: "role", role: next }, event);
            }}
          >
            <For each={choices()} keyed={({ value }) => value}>
              {(choice) => <option value={choice().value}>{choice().label}</option>}
            </For>
          </select>
        </div>
      </Show>
      <Show when={props.canResend && props.entry.kind === "invitation"}>
        <Button
          class="culmen-access-list__resend"
          variant="ghost"
          size="sm"
          aria-label={t("accessList.resendTo", { name: props.entry.name })}
          onKeyDown={ignoreHeldEnter}
          onClick={(event) => {
            if (event.detail <= 1 && !props.state.isRunning) props.onResend(props.entry, event);
          }}
        >
          {t("accessList.resend")}
        </Button>
      </Show>
      <Show when={props.canRemove && canRemove(props.entry, props.isOnlyOwner)}>
        <IconButton
          class="culmen-access-list__remove"
          icon={closeIcon}
          size="sm"
          aria-label={t("accessList.remove", { name: props.entry.name })}
          aria-describedby={describedBy()}
          onKeyDown={ignoreHeldEnter}
          onClick={(event) => {
            if (event.detail <= 1) props.onRequest(props.entry, { kind: "remove" }, event);
          }}
        />
      </Show>
      <Show when={props.state.refusal}>
        {(refusal) => (
          <span class="culmen-access-list__problem" id={problemId}>
            {refusalText(refusal(), t)}
          </span>
        )}
      </Show>
    </li>
  );
}

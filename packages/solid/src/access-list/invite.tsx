import { createMemo, createUniqueId, flush, For, Show } from "solid-js";
import { accessListMessages, announce } from "@culmen/core";
import {
  type AccessEntry,
  type AccessGiven,
  type AccessSession,
  type AccessState,
  type canceled,
  checkInvitation,
  chosenRole,
  entryState,
  type Invitation,
  type InviteAnswer,
  inviteeProblemText,
  inviteRoles,
  refusalText,
} from "@culmen/core/engines/access";
import { Button } from "../button/button.tsx";
import { ignoreHeldEnter } from "../held-enter.ts";
import { exactText } from "../hidden-text.tsx";
import { useMessages } from "../locale/locale.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { TagsInput } from "../tags-input/tags-input.tsx";

export interface InviteProps {
  session: AccessSession;
  state: AccessState;
  given: AccessGiven;
  canResend: boolean;
  onResend: (entry: AccessEntry, event: Event) => void;
  onSend: (invitation: Invitation, event: Event) => InviteAnswer | typeof canceled;
}

export function Invite(props: InviteProps) {
  const { t } = useMessages(accessListMessages);
  const problemsId = createUniqueId();
  const noteId = createUniqueId();
  const descriptionId = createUniqueId();
  let form!: HTMLFormElement;

  const check = createMemo(() => checkInvitation(props.state, props.given));
  const role = () => chosenRole(props.state, props.given);
  const roles = () => inviteRoles(props.given.roles, props.given.ownerRole);
  const description = () => roles().find(({ value }) => value === role())?.description;
  const general = createMemo(() => {
    const { isMissing, refusal } = props.state;
    const { over } = check();
    if (isMissing) return t("accessList.missing");
    if (refusal) return refusalText(refusal, t);
    if (over > 0)
      return t("accessList.tooMany", { count: over, most: props.given.maxInvites ?? 20 });
    return undefined;
  });
  const hasProblems = () => general() !== undefined || check().problems.length > 0;
  const field = () => form.querySelector<HTMLInputElement>(".culmen-combobox__input")!;

  const checkNow = () => checkInvitation(props.session.read(), props.session.given()).problems;

  const sayAdded = (before: readonly string[]) => {
    const added = checkNow().find(({ email }) => !before.includes(email));
    if (added) announce(inviteeProblemText(added, t), { from: form });
  };

  const goBack = () => {
    flush();
    if (form.contains(document.activeElement)) field().focus();
  };

  const send = (event: SubmitEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (field().value.trim() !== "" && document.activeElement === field()) {
      field().blur();
      flush();
      field().focus();
    }
    const { onSend } = props;
    const outcome = props.session.invite((invitation) => {
      const answer = onSend(invitation, event);
      if (answer instanceof Promise) answer.then(goBack, goBack);
      return answer;
    });
    if (outcome === "busy") return;
    if (outcome === "sending") {
      if (!props.session.read().isSending) goBack();
      return;
    }
    flush();
    if (document.activeElement !== field()) return field().focus();
    const [first] = checkNow();
    const text = first ? inviteeProblemText(first, t) : general();
    if (text) announce(text, { from: form, priority: "now" });
  };

  return (
    <form
      class="culmen-access-list__invite"
      novalidate
      ref={form}
      onKeyDown={ignoreHeldEnter}
      onSubmit={send}
      aria-busy={props.state.isSending ? "true" : undefined}
    >
      <TagsInput
        class="culmen-access-list__emails"
        label={t("accessList.emails")}
        inputmode="email"
        autocapitalize="none"
        spellcheck="false"
        value={props.state.emails}
        readonly={props.state.isSending}
        invalid={hasProblems()}
        aria-describedby={
          [hasProblems() && problemsId, check().outside.length > 0 && noteId]
            .filter(Boolean)
            .join(" ") || undefined
        }
        onValueChange={(emails) => {
          const before = props.session.read().emails;
          props.session.write(emails);
          sayAdded(before);
        }}
      />
      <NativeSelect
        class="culmen-access-list__invite-role"
        label={t("accessList.role")}
        items={roles()}
        value={role()}
        aria-describedby={description() ? descriptionId : undefined}
        onValueChange={(value) => props.session.setRole(value)}
      />
      <Button
        class="culmen-access-list__send"
        type="submit"
        loading={props.state.isSending}
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => {
          if (event.detail > 1) event.preventDefault();
        }}
      >
        {t("accessList.send")}
      </Button>
      <Show when={description()}>
        <p class="culmen-access-list__note" id={descriptionId}>
          {description()}
        </p>
      </Show>
      <Show when={hasProblems()}>
        <ul class="culmen-access-list__problems" role="list" id={problemsId}>
          <Show when={general()}>
            <li class="culmen-access-list__problem">{general()}</li>
          </Show>
          <For each={check().problems} keyed={({ email }) => email}>
            {(problem) => (
              <li class="culmen-access-list__problem">
                {exactText(() => inviteeProblemText(problem(), t), "prose")}
                <Show when={props.canResend && problem().reason === "invited" && problem().entry}>
                  {(entry) => (
                    <Button
                      class="culmen-access-list__resend"
                      variant="ghost"
                      size="sm"
                      aria-label={t("accessList.resendTo", { name: entry().name })}
                      onClick={(event) => {
                        const { email } = problem();
                        const { isRunning } = entryState(props.state, entry().id);
                        if (event.detail > 1 || isRunning) return;
                        props.onResend(entry(), event);
                        props.session.setEmails(props.state.emails.filter((one) => one !== email));
                        field().focus();
                      }}
                    >
                      {t("accessList.resend")}
                    </Button>
                  )}
                </Show>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <Show when={check().outside.length > 0}>
        <p class="culmen-access-list__note" id={noteId}>
          {t("accessList.outsideNote", { emails: check().outside.join(", ") })}
        </p>
      </Show>
    </form>
  );
}

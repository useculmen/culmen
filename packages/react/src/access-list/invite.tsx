"use client";

import { accessListMessages, announce } from "@culmen/core";
import {
  checkInvitation,
  chosenRole,
  entryState,
  inviteeProblemText,
  inviteRoles,
  refusalText,
  type AccessEntry,
  type AccessGiven,
  type AccessSession,
  type AccessState,
  type canceled,
  type Invitation,
  type InviteAnswer,
} from "@culmen/core/engines/access";
import { useId, useRef, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { ExactText } from "../hidden-text.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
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

const problemsNow = (session: AccessSession) =>
  checkInvitation(session.read(), session.given()).problems;

export function Invite({ session, state, given, canResend, onResend, onSend }: InviteProps) {
  const { t } = useMessages(accessListMessages);
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLInputElement>(null);

  const { emails, isSending, isMissing, refusal } = state;
  const { problems, outside, over } = checkInvitation(state, given);
  const role = chosenRole(state, given);
  const roles = inviteRoles(given.roles, given.ownerRole);
  const description = roles.find(({ value }) => value === role)?.description;
  const most = given.maxInvites ?? 20;
  const general = isMissing
    ? t("accessList.missing")
    : refusal
      ? refusalText(refusal, t)
      : over > 0
        ? t("accessList.tooMany", { count: over, most })
        : undefined;
  const hasProblems = general !== undefined || problems.length > 0;

  const problemsId = hasProblems ? `${id}-problems` : undefined;
  const noteId = outside.length > 0 ? `${id}-note` : undefined;
  const describedBy = [problemsId, noteId].filter(Boolean).join(" ") || undefined;

  const goBack = () => {
    if (form.current?.contains(document.activeElement)) field.current!.focus();
  };

  const send = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const { nativeEvent } = event;
    if (field.current!.value.trim() !== "" && document.activeElement === field.current) {
      field.current!.blur();
      field.current!.focus();
    }
    const outcome = session.invite((invitation) => {
      const answer = onSend(invitation, nativeEvent);
      if (answer instanceof Promise) answer.then(goBack, goBack);
      return answer;
    });
    if (outcome === "busy") return;
    if (outcome === "sending") {
      if (!session.read().isSending) goBack();
      return;
    }
    flushSync(() => {});
    if (document.activeElement !== field.current) {
      field.current!.focus();
      return;
    }
    const [first] = problemsNow(session);
    const text = first
      ? inviteeProblemText(first, t)
      : outcome === "missing"
        ? t("accessList.missing")
        : general;
    if (text) announce(text, { from: event.currentTarget, priority: "now" });
  };

  return (
    <form
      className="culmen-access-list__invite"
      noValidate
      ref={form}
      onKeyDown={ignoreHeldEnter}
      onSubmit={send}
      aria-busy={isSending ? true : undefined}
    >
      <TagsInput
        className="culmen-access-list__emails"
        label={t("accessList.emails")}
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        ref={field}
        value={emails}
        readOnly={isSending}
        invalid={hasProblems}
        aria-describedby={describedBy}
        onValueChange={(next) => {
          session.write(next);
          const added = problemsNow(session).find(({ email }) => !emails.includes(email));
          if (added) announce(inviteeProblemText(added, t), { from: form.current! });
        }}
      />
      <NativeSelect
        className="culmen-access-list__invite-role"
        label={t("accessList.role")}
        items={roles}
        value={role}
        aria-describedby={description ? `${id}-description` : undefined}
        onValueChange={session.setRole}
      />
      <Button
        className="culmen-access-list__send"
        type="submit"
        loading={isSending}
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => {
          if (event.detail > 1) event.preventDefault();
        }}
      >
        {t("accessList.send")}
      </Button>
      {description && (
        <p className="culmen-access-list__note" id={`${id}-description`}>
          {description}
        </p>
      )}
      {hasProblems && (
        <ul className="culmen-access-list__problems" role="list" id={problemsId}>
          {general && <li className="culmen-access-list__problem">{general}</li>}
          {problems.map((problem) => {
            const { email, reason, entry } = problem;
            return (
              <li key={email} className="culmen-access-list__problem">
                <ExactText text={inviteeProblemText(problem, t)} kind="prose" />
                {canResend && reason === "invited" && entry && (
                  <Button
                    className="culmen-access-list__resend"
                    variant="ghost"
                    size="sm"
                    aria-label={t("accessList.resendTo", { name: entry.name })}
                    onClick={({ detail: presses, nativeEvent }) => {
                      if (presses > 1 || entryState(state, entry.id).isRunning) return;
                      onResend(entry, nativeEvent);
                      session.setEmails(emails.filter((one) => one !== email));
                      field.current!.focus();
                    }}
                  >
                    {t("accessList.resend")}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {outside.length > 0 && (
        <p className="culmen-access-list__note" id={noteId}>
          {t("accessList.outsideNote", { emails: outside.join(", ") })}
        </p>
      )}
    </form>
  );
}

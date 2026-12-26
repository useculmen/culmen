import { defineAction, type OfferedAction } from "../bridge/offers.ts";
import { accessActions } from "./actions.ts";
import { inviteRoles } from "./entries.ts";
import { readEmails, uniqueEmails } from "./invitees.ts";
import {
  checkInvitation,
  chosenRole,
  entryState,
  generalAccess,
  type AccessSession,
} from "./session.ts";

const toolNoun = (noun: string) =>
  noun
    .split(/[^A-Za-z0-9]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

export const accessOffers = (
  session: AccessSession,
  { label, noun = "", canInvite }: { label: string; noun?: string; canInvite: boolean },
): Record<string, OfferedAction> => {
  const about = toolNoun(noun);
  const draft = () => {
    const state = session.read();
    const { problems, outside, over } = checkInvitation(state, session.given());
    return {
      emails: state.emails,
      role: chosenRole(state, session.given()),
      problems: problems.map(({ email, reason, message }) => ({
        email,
        reason,
        ...(message && { message }),
      })),
      outside,
      ...(over > 0 && { tooManyBy: over }),
    };
  };
  let turn: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(run: () => Promise<T>) => {
    const result = turn.then(run);
    turn = result.catch(() => undefined);
    return result;
  };
  const roles = () => inviteRoles(session.given().roles, session.given().ownerRole);
  return {
    [`read${about}Access`]: defineAction(
      { ...accessActions.readAccess, summary: `${label}: ${accessActions.readAccess.summary}` },
      () => {
        const { entries, general, status: loading = "done" } = session.given();
        const state = session.read();
        return {
          ...(loading !== "done" && { status: loading }),
          entries: entries.map(
            ({ id, kind, name, email, role, status, setBy, isYou, isOutside }) => ({
              id,
              kind,
              name,
              role: entryState(state, id).value ?? role,
              ...(email && { email }),
              ...(kind === "invitation" && { status: status ?? "pending" }),
              ...(setBy && { setBy }),
              ...(isYou && { isYou }),
              ...(isOutside && { isOutside }),
            }),
          ),
          roles: roles().map(({ value, label: name, detail }) => ({
            value,
            label: name,
            ...(detail && { detail }),
          })),
          ...(general && { general: entryState(state, generalAccess).value ?? general.value }),
          ...(canInvite && { invitation: draft() }),
        };
      },
    ),
    ...(canInvite && {
      [`draft${about}Invite`]: defineAction(
        { ...accessActions.draftInvite, summary: `${label}: ${accessActions.draftInvite.summary}` },
        ({ emails, role }, { change }) =>
          inTurn(async () => {
            if (session.read().isSending) throw new Error("An invitation is being sent.");
            if (role !== undefined && !roles().some(({ value }) => value === role))
              throw new Error(
                `There is no role ${role}. Use one of: ${roles()
                  .map(({ value }) => value)
                  .join(", ")}.`,
              );
            await change(
              {
                key: `${about}Invite.emails`,
                label: "Invited addresses",
                read: () => session.read().emails,
                write: session.setEmails,
                text: (value) => value.join(", "),
              },
              uniqueEmails([...session.read().emails, ...readEmails(emails.join("\n"))]),
            );
            if (role !== undefined)
              await change(
                {
                  key: `${about}Invite.role`,
                  label: "Role of the invited",
                  read: () => chosenRole(session.read(), session.given()),
                  write: session.setRole,
                },
                role,
              );
            return draft();
          }),
      ),
    }),
  };
};

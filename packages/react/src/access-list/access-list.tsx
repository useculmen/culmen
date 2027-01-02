"use client";

import { accessListMessages, announce, type ChangeDetails } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  accessGroups,
  accessOffers,
  canceled,
  createAccessSession,
  entryState,
  generalAccess,
  isUrgentOutcome,
  needsConfirm,
  onlyOwner,
  outcomeText,
  refusalText,
  roleLabel,
  type AccessChange,
  type AccessEntry,
  type AccessOutcome,
  type Invitation,
} from "@culmen/core/engines/access";
import {
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { classes } from "../classes.ts";
import { CopyButton } from "../copy-button/copy-button.tsx";
import { useListFocus } from "../list-focus.ts";
import { LoadState } from "../load-state/load-state.tsx";
import { useMessages } from "../locale/locale.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { mergeRefs } from "../refs.ts";
import { useKept, useKeptCallback } from "../use-kept.ts";
import type { Confirm } from "./confirm.tsx";
import { Invite } from "./invite.tsx";
import { loadConfirm } from "./load-confirm.ts";
import { Row } from "./row.tsx";
import type { AccessListProps } from "./types.ts";

const SteadyRow = memo(Row);

const control = "select, button";

const answered = <T,>(details: ChangeDetails, answer: T) => (details.canceled ? canceled : answer);

export function AccessList({
  label,
  entries: givenEntries,
  roles: givenRoles,
  ownerRole,
  defaultRole,
  defaultEmails,
  domains,
  maxInvites,
  status = "done",
  onRetry,
  onInvite,
  onRoleChange,
  onRemove,
  onResend,
  general,
  onGeneralChange,
  link,
  operator,
  actionNoun,
  headingLevel = 3,
  className,
  ref,
  ...rest
}: AccessListProps) {
  const { t, locale } = useMessages(accessListMessages);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const fallback = useRef<HTMLDivElement>(null);
  const people = useRef<HTMLUListElement>(null);
  const invitations = useRef<HTMLUListElement>(null);
  const entries = useKept(givenEntries);
  const roles = useKept(givenRoles);

  const say = useKeptCallback((outcome: AccessOutcome) => {
    if (!root.current) return;
    announce(outcomeText(outcome, t), {
      from: root.current,
      priority: isUrgentOutcome(outcome) ? "now" : "next",
    });
  });
  const [session] = useState(() => createAccessSession(say, defaultEmails));
  const state = useSyncExternalStore(session.subscribe, session.read, session.read);
  const given = { entries, roles, ownerRole, defaultRole, domains, maxInvites, general, status };
  useLayoutEffect(() => session.follow(given));

  useLayoutEffect(
    () => session.keepOnly(entries.map(({ id: entryId }) => entryId)),
    [session, entries],
  );

  const canInvite = onInvite !== undefined;
  useEffect(
    () =>
      operator?.offer(
        accessOffers(session, { label, canInvite, ...(actionNoun && { noun: actionNoun }) }),
      ),
    [operator, session, label, canInvite, actionNoun],
  );

  const groups = accessGroups(entries, locale);
  const owner = onlyOwner(entries, ownerRole, state.entries);
  const keepPeopleFocus = useListFocus(groups.people, { list: people, control, fallback });
  const keepInvitationFocus = useListFocus(groups.invitations, {
    list: invitations,
    control,
    fallback,
  });

  const [asked, setAsked] = useState<{ id: string; change: AccessChange }>();
  const [loaded, setLoaded] = useState<{ Part: typeof Confirm }>();

  const latest = useRef({ onRoleChange, onRemove, onResend, onGeneralChange });
  useLayoutEffect(() => {
    latest.current = { onRoleChange, onRemove, onResend, onGeneralChange };
  });

  const perform = (
    { id: entryId, kind, name }: AccessEntry,
    change: AccessChange,
    event: Event,
  ) => {
    const removal = { canceled: false };
    session.change(
      entryId,
      change.kind === "role"
        ? {
            kind: "set",
            name,
            value: change.role,
            send: () => {
              const details = changeFrom("item-press", event);
              const answer = latest.current.onRoleChange?.(entryId, change.role, details);
              return answered(details, answer);
            },
          }
        : {
            kind: "remove",
            name,
            onKept: () => {
              removal.canceled = true;
            },
            send: () => {
              const details = changeFrom("remove-press", event);
              (kind === "invitation" ? keepInvitationFocus : keepPeopleFocus)(entryId, removal);
              return answered(details, latest.current.onRemove?.(entryId, details));
            },
          },
    );
  };

  const request = useKeptCallback((entry: AccessEntry, change: AccessChange, event: Event) => {
    if (!needsConfirm(entry, change, roles)) {
      perform(entry, change, event);
      return;
    }
    setAsked({ id: entry.id, change });
    if (loaded) return;
    loadConfirm().then(
      ({ Confirm: Part }) => setLoaded({ Part }),
      () => {
        setAsked(undefined);
        say({ kind: "refused", refusal: {} });
      },
    );
  });
  const resend = useKeptCallback((entry: AccessEntry, event: Event) =>
    session.change(entry.id, {
      kind: "resend",
      name: entry.name,
      send: () => {
        const details = changeFrom("resend-press", event);
        return answered(details, latest.current.onResend?.(entry.id, details));
      },
    }),
  );

  const shared = entryState(state, generalAccess);
  const sharedValue = shared.value ?? general?.value ?? "";
  const sharedNote = shared.refusal
    ? refusalText(shared.refusal, t)
    : general?.options.find(({ value }) => value === sharedValue)?.description;

  const Title = `h${headingLevel}` as const;

  return (
    <div
      role="group"
      aria-label={label}
      {...rest}
      ref={attach}
      className={classes("culmen-access-list", className)}
    >
      {onInvite && (
        <Invite
          session={session}
          state={state}
          given={given}
          canResend={onResend !== undefined}
          onResend={resend}
          onSend={(invitation: Invitation, event) => {
            const details = changeFrom("submit", event);
            return answered(details, onInvite(invitation, details));
          }}
        />
      )}
      {(general || link) && (
        <div className="culmen-access-list__sharing">
          {general &&
            (onGeneralChange ? (
              <NativeSelect
                className="culmen-access-list__general"
                label={t("accessList.general")}
                aria-describedby={sharedNote ? `${id}-general` : undefined}
                aria-busy={shared.isRunning ? true : undefined}
                items={general.options}
                value={sharedValue}
                onValueChange={(value, { event }) =>
                  session.change(generalAccess, {
                    kind: "set",
                    name: t("accessList.general"),
                    value,
                    send: () => {
                      const details = changeFrom("item-press", event);
                      return answered(details, latest.current.onGeneralChange?.(value, details));
                    },
                  })
                }
              />
            ) : (
              <p className="culmen-access-list__general">
                {t("accessList.general")}: {roleLabel(general.value, general.options)}
              </p>
            ))}
          {link && (
            <CopyButton className="culmen-access-list__link" variant="outline" value={link}>
              {t("accessList.copyLink")}
            </CopyButton>
          )}
          {sharedNote && (
            <p
              className={
                shared.refusal ? "culmen-access-list__problem" : "culmen-access-list__note"
              }
              id={`${id}-general`}
            >
              {sharedNote}
            </p>
          )}
        </div>
      )}
      <LoadState
        ref={fallback}
        status={status}
        empty={entries.length === 0}
        label={t("accessList.people")}
        headingLevel={headingLevel}
        onRetry={onRetry}
        emptyState={<p className="culmen-access-list__empty">{t("accessList.empty")}</p>}
      >
        {(["people", "invitations"] as const).map(
          (kind) =>
            groups[kind].length > 0 && (
              <div key={kind} className="culmen-access-list__section">
                <Title className="culmen-access-list__heading" id={`${id}-${kind}`}>
                  {t(`accessList.${kind}`)}
                </Title>
                <ul
                  className="culmen-access-list__list"
                  role="list"
                  aria-labelledby={`${id}-${kind}`}
                  ref={kind === "people" ? people : invitations}
                >
                  {groups[kind].map((entry) => (
                    <SteadyRow
                      key={entry.id}
                      entry={entry}
                      state={entryState(state, entry.id)}
                      roles={roles}
                      ownerRole={ownerRole}
                      isOnlyOwner={owner === entry.id}
                      canChange={onRoleChange !== undefined}
                      isRemovable={onRemove !== undefined}
                      canResend={onResend !== undefined}
                      onRequest={request}
                      onResend={resend}
                    />
                  ))}
                </ul>
              </div>
            ),
        )}
      </LoadState>
      {loaded && (
        <loaded.Part
          change={asked?.change}
          roles={roles}
          onClose={() => setAsked(undefined)}
          onConfirm={(event) => {
            const entry = entries.find((one) => one.id === asked?.id);
            if (entry && asked) perform(entry, asked.change, event);
          }}
        />
      )}
    </div>
  );
}

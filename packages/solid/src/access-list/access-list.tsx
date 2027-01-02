import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  omit,
  Show,
  untrack,
} from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { accessListMessages, announce, type ChangeDetails, type LoadStatus } from "@culmen/core";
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
  type AccessAnswer,
  type AccessChange,
  type AccessEntry,
  type AccessRole,
  type GeneralAccess,
  type Invitation,
  type InviteAnswer,
} from "@culmen/core/engines/access";
import type { Operator } from "@culmen/core/engines/bridge";
import { changeFrom } from "../change.ts";
import { CopyButton } from "../copy-button/copy-button.tsx";
import { createListFocus } from "../list-focus.ts";
import { LoadState } from "../load-state/load-state.tsx";
import { useMessages } from "../locale/locale.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { createStoreSignal } from "../store-signal/store-signal.ts";
import type { Confirm } from "./confirm.tsx";
import { Invite } from "./invite.tsx";
import { Row } from "./row.tsx";

export interface AccessListProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  label: string;
  entries: readonly AccessEntry[];
  roles: readonly AccessRole[];
  ownerRole?: string | undefined;
  defaultRole?: string | undefined;
  defaultEmails?: readonly string[] | undefined;
  domains?: readonly string[] | undefined;
  maxInvites?: number | undefined;
  status?: LoadStatus | undefined;
  onRetry?: (() => void) | undefined;
  onInvite?:
    | ((invitation: Invitation, details: ChangeDetails<"submit">) => InviteAnswer)
    | undefined;
  onRoleChange?:
    | ((id: string, role: string, details: ChangeDetails<"item-press">) => AccessAnswer)
    | undefined;
  onRemove?: ((id: string, details: ChangeDetails<"remove-press">) => AccessAnswer) | undefined;
  onResend?: ((id: string, details: ChangeDetails<"resend-press">) => AccessAnswer) | undefined;
  general?: GeneralAccess | undefined;
  onGeneralChange?:
    | ((value: string, details: ChangeDetails<"item-press">) => AccessAnswer)
    | undefined;
  link?: string | undefined;
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}

const answered = <T,>(details: ChangeDetails, answer: T) => (details.canceled ? canceled : answer);

export function AccessList(props: AccessListProps) {
  const { t, locale } = useMessages(accessListMessages);
  const rest = omit(
    props,
    "label",
    "entries",
    "roles",
    "ownerRole",
    "defaultRole",
    "defaultEmails",
    "domains",
    "maxInvites",
    "status",
    "onRetry",
    "onInvite",
    "onRoleChange",
    "onRemove",
    "onResend",
    "general",
    "onGeneralChange",
    "link",
    "operator",
    "actionNoun",
    "headingLevel",
    "class",
    "ref",
  );
  const generalId = createUniqueId();
  let root!: HTMLDivElement;
  let people: HTMLUListElement | undefined;
  let invitations: HTMLUListElement | undefined;

  const session = createAccessSession(
    (outcome) => {
      if (!root.isConnected) return;
      announce(outcomeText(outcome, t), {
        from: root,
        priority: isUrgentOutcome(outcome) ? "now" : "next",
      });
    },
    untrack(() => props.defaultEmails),
  );
  session.follow(props);
  const state = createStoreSignal(session.subscribe, session.read);

  createEffect(
    () => ({
      operator: props.operator,
      label: props.label,
      noun: props.actionNoun,
      canInvite: props.onInvite !== undefined,
    }),
    ({ operator, label, noun, canInvite }) =>
      operator?.offer(accessOffers(session, { label, canInvite, ...(noun && { noun }) })),
  );

  const groups = createMemo(() => accessGroups(props.entries, locale()));
  const owner = createMemo(() => onlyOwner(props.entries, props.ownerRole, state().entries));

  createEffect(
    () => props.entries.map(({ id }) => id),
    (ids) => session.keepOnly(ids),
  );

  const fallback = () => root.querySelector<HTMLElement>(".culmen-load-state")!;
  const control = "select, button";
  const keepPeopleFocus = createListFocus(() => groups().people.map(({ id }) => id), {
    list: () => (people?.isConnected ? people : undefined),
    control,
    fallback,
  });
  const keepInvitationFocus = createListFocus(() => groups().invitations.map(({ id }) => id), {
    list: () => (invitations?.isConnected ? invitations : undefined),
    control,
    fallback,
  });

  const [asked, setAsked] = createSignal<{ id: string; change: AccessChange }>();
  const [loaded, setLoaded] = createSignal<{ Confirm: typeof Confirm }>();

  const perform = (entry: AccessEntry, change: AccessChange, event: Event) => {
    const { id, kind, name } = entry;
    if (change.kind === "role") {
      const { role } = change;
      session.change(id, {
        kind: "set",
        name,
        value: role,
        send: () => {
          const details = changeFrom("item-press", event);
          return answered(details, props.onRoleChange?.(id, role, details));
        },
      });
      return;
    }
    const removal = { canceled: false };
    session.change(id, {
      kind: "remove",
      name,
      onKept: () => {
        removal.canceled = true;
      },
      send: () => {
        const details = changeFrom("remove-press", event);
        (kind === "invitation" ? keepInvitationFocus : keepPeopleFocus)(id, removal);
        return answered(details, props.onRemove?.(id, details));
      },
    });
  };

  const request = (entry: AccessEntry, change: AccessChange, event: Event) => {
    if (!needsConfirm(entry, change, props.roles)) return perform(entry, change, event);
    setAsked({ id: entry.id, change });
    if (loaded()) return;
    import("./confirm.tsx").then(
      ({ Confirm: part }) => setLoaded({ Confirm: part }),
      () => {
        setAsked(undefined);
        announce(t("accessList.notSaved"), { from: root, priority: "now" });
      },
    );
  };

  const resend = ({ id, name }: AccessEntry, event: Event) =>
    session.change(id, {
      kind: "resend",
      name,
      send: () => {
        const details = changeFrom("resend-press", event);
        return answered(details, props.onResend?.(id, details));
      },
    });

  const general = () => entryState(state(), generalAccess);
  const generalValue = () => general().value ?? props.general?.value ?? "";
  const generalNote = () => {
    const { refusal } = general();
    if (refusal) return refusalText(refusal, t);
    return props.general?.options.find(({ value }) => value === generalValue())?.description;
  };

  const section = (kind: "people" | "invitations", attach: (element: HTMLUListElement) => void) => {
    const headingId = createUniqueId();
    return (
      <Show when={groups()[kind].length > 0}>
        <div class="culmen-access-list__section">
          <Dynamic
            component={`h${props.headingLevel ?? 3}`}
            class="culmen-access-list__heading"
            id={headingId}
          >
            {t(`accessList.${kind}`)}
          </Dynamic>
          <ul class="culmen-access-list__list" role="list" aria-labelledby={headingId} ref={attach}>
            <For each={groups()[kind]} keyed={({ id }) => id}>
              {(entry) => (
                <Row
                  entry={entry()}
                  state={entryState(state(), entry().id)}
                  roles={props.roles}
                  ownerRole={props.ownerRole}
                  isOnlyOwner={owner() === entry().id}
                  canChange={props.onRoleChange !== undefined}
                  canRemove={props.onRemove !== undefined}
                  canResend={props.onResend !== undefined}
                  onRequest={request}
                  onResend={resend}
                />
              )}
            </For>
          </ul>
        </div>
      </Show>
    );
  };

  return (
    <div
      role="group"
      aria-label={props.label}
      {...rest}
      class={["culmen-access-list", props.class]}
      ref={[props.ref, (element) => (root = element)]}
    >
      <Show when={props.onInvite}>
        <Invite
          session={session}
          state={state()}
          given={props}
          canResend={props.onResend !== undefined}
          onResend={resend}
          onSend={(invitation, event) => {
            const details = changeFrom("submit", event);
            return answered(details, props.onInvite?.(invitation, details));
          }}
        />
      </Show>
      <Show when={props.general || props.link}>
        <div class="culmen-access-list__sharing">
          <Show when={props.general}>
            {(given) => (
              <Show
                when={props.onGeneralChange}
                fallback={
                  <p class="culmen-access-list__general">
                    {t("accessList.general")}: {roleLabel(given().value, given().options)}
                  </p>
                }
              >
                <NativeSelect
                  class="culmen-access-list__general"
                  label={t("accessList.general")}
                  aria-describedby={generalNote() ? generalId : undefined}
                  aria-busy={general().isRunning ? "true" : undefined}
                  items={given().options}
                  value={generalValue()}
                  onValueChange={(value, { event }) =>
                    session.change(generalAccess, {
                      kind: "set",
                      name: t("accessList.general"),
                      value,
                      send: () => {
                        const details = changeFrom("item-press", event);
                        return answered(details, props.onGeneralChange?.(value, details));
                      },
                    })
                  }
                />
              </Show>
            )}
          </Show>
          <Show when={props.link}>
            {(link) => (
              <CopyButton class="culmen-access-list__link" variant="outline" value={link()}>
                {t("accessList.copyLink")}
              </CopyButton>
            )}
          </Show>
          <Show when={generalNote()}>
            {(note) => (
              <p
                class={
                  general().refusal ? "culmen-access-list__problem" : "culmen-access-list__note"
                }
                id={generalId}
              >
                {note()}
              </p>
            )}
          </Show>
        </div>
      </Show>
      <LoadState
        status={props.status ?? "done"}
        empty={props.entries.length === 0}
        label={t("accessList.people")}
        headingLevel={props.headingLevel ?? 3}
        onRetry={props.onRetry}
        emptyState={<p class="culmen-access-list__empty">{t("accessList.empty")}</p>}
      >
        {section("people", (element) => (people = element))}
        {section("invitations", (element) => (invitations = element))}
      </LoadState>
      <Show when={loaded()} keyed>
        {({ Confirm: Part }) => (
          <Part
            change={asked()?.change}
            roles={props.roles}
            onClose={() => setAsked(undefined)}
            onConfirm={(event) => {
              const { id, change } = asked() ?? {};
              const entry = props.entries.find((one) => one.id === id);
              if (entry && change) perform(entry, change, event);
            }}
          />
        )}
      </Show>
    </div>
  );
}

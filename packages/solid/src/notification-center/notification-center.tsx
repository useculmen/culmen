import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  flush,
  For,
  omit,
  Show,
  untrack,
  useContext,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announce,
  keepEqual,
  safeUrl,
  unreadBadge,
  type ChangeDetails,
  type LoadStatus,
  type SpecProps,
} from "@culmen/core";
import type { Operator } from "@culmen/core/engines/bridge";
import {
  canceled,
  createNotificationSession,
  describeArrivals,
  describeTrigger,
  notificationCenterMessages,
  notificationGroups,
  notificationOffers,
  refusalText,
  splitArrivals,
  type ItemState,
  type LinkPressDetails,
  type NotificationAnswer,
  type NotificationItem,
} from "@culmen/core/engines/notifications";
import type spec from "@culmen/core/specs/notification-center";
import { notificationIcon, settingsIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { createFocusReturn } from "../focus-return.ts";
import { Heading, type HeadingLevel } from "../heading/heading.tsx";
import { createHint } from "../icon-button/hint.tsx";
import { Icon } from "../icon/icon.tsx";
import { LoadState } from "../load-state/load-state.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createMovedFocus } from "../moved-focus.ts";
import { Popover, type PopoverRootProps, type PopoverTriggerProps } from "../popover/popover.tsx";
import { createStoreSignal } from "../store-signal/store-signal.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import { Row } from "./row.tsx";

type NotificationCenterSpecProps = SpecProps<typeof spec>;

interface NotificationSourceProps extends NotificationCenterSpecProps {
  items: readonly NotificationItem[];
  unread?: number | undefined;
  status?: LoadStatus | undefined;
  onRetry?: (() => void) | undefined;
  hasMore?: boolean | undefined;
  onLoadMore?: (() => void) | undefined;
  onOpen?: ((id: string, details: LinkPressDetails) => void) | undefined;
  onReadChange?:
    | ((
        id: string,
        isUnread: boolean,
        details: ChangeDetails<"link-press" | "toggle-press">,
      ) => NotificationAnswer)
    | undefined;
  onReadAll?:
    | ((newest: string, details: ChangeDetails<"read-all-press">) => NotificationAnswer)
    | undefined;
  onAction?:
    | ((id: string, action: string, details: ChangeDetails<"action-press">) => NotificationAnswer)
    | undefined;
  settingsHref?: string | undefined;
  label?: string | undefined;
  empty?: JSX.Element;
  timeZone?: string | undefined;
  headingLevel?: HeadingLevel | undefined;
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
}

export interface NotificationCenterProps
  extends
    NotificationSourceProps,
    Pick<PopoverRootProps, "open" | "defaultOpen" | "onOpenChange">,
    Omit<PopoverTriggerProps, keyof NotificationSourceProps | "children"> {}

export interface NotificationCenterListProps
  extends
    NotificationSourceProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof NotificationSourceProps | "children"> {}

const sourceProps = [
  "items",
  "unread",
  "status",
  "onRetry",
  "hasMore",
  "onLoadMore",
  "onOpen",
  "onReadChange",
  "onReadAll",
  "onAction",
  "settingsHref",
  "label",
  "empty",
  "timeZone",
  "headingLevel",
  "operator",
  "actionNoun",
] as const satisfies readonly (keyof NotificationSourceProps)[];

type OpenChange = Parameters<NonNullable<PopoverRootProps["onOpenChange"]>>[1];

const highestBadge = 99;

function createSource(props: NotificationSourceProps) {
  const { t, locale } = useMessages(notificationCenterMessages);
  let root: HTMLElement | undefined;
  const from = () => (root ? { from: root } : {});
  const title = () => props.label ?? t("notificationCenter.title");
  const items = createMemo<readonly NotificationItem[]>((last) =>
    keepEqual(last, [...props.items]),
  );
  const session = createNotificationSession((refusal) => {
    if (root?.isConnected)
      announce(refusalText(refusal, t), {
        ...from(),
        priority: "now",
        level: "brief",
        topic: `culmen-notifications ${refusalText(refusal, t)}`,
      });
  });
  const state = createStoreSignal(session.subscribe, session.read);
  const states = createMemo(() => {
    state();
    return session.itemStates(items());
  });
  const unread = createMemo(() => {
    state();
    return session.unread(items(), props.unread);
  });
  const split = createMemo(() => splitArrivals(items(), state().held));

  const sendUnread =
    (id: string, isUnread: boolean, reason: "link-press" | "toggle-press", event?: Event) => () => {
      const details = changeFrom(reason, event);
      const answer = props.onReadChange?.(id, isUnread, details);
      return details.canceled ? canceled : answer;
    };
  const sendReadAll = (newest: string, event: MouseEvent) => () => {
    const details = changeFrom("read-all-press", event);
    const answer = props.onReadAll?.(newest, details);
    return details.canceled ? canceled : answer;
  };
  const sendAction = (id: string, action: string, event: MouseEvent) => () => {
    const details = changeFrom("action-press", event);
    const answer = props.onAction?.(id, action, details);
    return details.canceled ? canceled : answer;
  };
  const setUnread = (
    id: string,
    isUnread: boolean,
    ...why: [Parameters<typeof sendUnread>[2], Event?]
  ) => session.setUnread(id, isUnread, sendUnread(id, isUnread, ...why));

  createEffect(
    () => ({ given: items(), status: props.status }),
    ({ given, status }) => {
      const arrived = session.follow(given, status);
      if (arrived.length === 0) return;
      announce(describeArrivals(arrived, t), {
        ...from(),
        priority: "whenever",
        level: "brief",
        topic: `culmen-notifications ${arrived.map(({ id }) => id).join(" ")}`,
      });
    },
  );
  const offered = createMemo<{
    operator: Operator | undefined;
    label: string;
    noun: string | undefined;
    canMark: boolean;
  }>((last) =>
    keepEqual(last, {
      operator: props.operator,
      label: title(),
      noun: props.actionNoun,
      canMark: props.onReadChange !== undefined,
    }),
  );
  createEffect(offered, ({ operator, label, noun, canMark }) =>
    operator?.offer(
      notificationOffers(
        label,
        session,
        () => ({
          items: items(),
          unread: props.unread,
          status: props.status,
          hasMore: props.hasMore,
          setUnread: (id, isUnread) => setUnread(id, isUnread, "toggle-press"),
        }),
        { noun, canMark },
      ),
    ),
  );

  return {
    t,
    locale,
    title,
    session,
    items,
    split,
    states,
    unread,
    setUnread,
    readAllRefusal: () => state().readAll?.refusal,
    readAll: async (event: MouseEvent) => {
      const { shown } = split();
      const newest = shown[0]?.id;
      if (newest === undefined) return;
      const outcome = await session.readAll(shown, sendReadAll(newest, event));
      if (outcome === "saved" && root?.isConnected)
        announce(t("notificationCenter.allRead"), { ...from(), priority: "next", level: "quiet" });
    },
    act: (id: string, action: string, event: MouseEvent) =>
      session.act(id, action, sendAction(id, action, event)),
    attach: (element: HTMLElement) => {
      root = element;
    },
  };
}

const Source = createContext<ReturnType<typeof createSource>>();

const useSource = () => useContext(Source);

const isNewTab = (event: MouseEvent) =>
  event.button === 1 || event.ctrlKey || event.metaKey || event.shiftKey;

const rowControls = "a[href], button";

function Panel(props: {
  settings: NotificationSourceProps;
  titleId: string;
  isOpen: boolean;
  onOpened?: (event: MouseEvent) => void;
  root?: Omit<JSX.HTMLAttributes<HTMLDivElement>, "children">;
}) {
  const source = useSource();
  const { t, locale, title, session, items, split, states, unread } = source;
  const prefix = createUniqueId();
  const ids = createMemo(() => split().shown.map(({ id }) => id));
  const sections = createMemo<ReturnType<typeof notificationGroups>>((last) =>
    keepEqual(
      last,
      notificationGroups(split().shown, {
        timeZone: props.settings.timeZone ?? "UTC",
        locale: locale(),
      }),
    ),
  );
  const level = () => props.settings.headingLevel ?? 2;
  const groupLevel = () => Math.min(level() + 1, 6) as HeadingLevel;
  const settingsHref = () => safeUrl(props.settings.settingsHref);
  const hasEarlier = () =>
    props.settings.hasMore === true && props.settings.onLoadMore !== undefined;
  const canReadAll = () =>
    props.settings.onReadAll !== undefined &&
    unread() > split().waiting.filter(({ id }) => states().get(id)!.isUnread).length;
  let panel!: HTMLDivElement;
  let heading!: HTMLHeadingElement;
  let focused = { id: "", index: 0, isBefore: false };

  const rows = () => [...panel.querySelectorAll<HTMLElement>(".culmen-notification-center__item")];
  const nearest = () => {
    const all = rows();
    const at = ids().indexOf(focused.id);
    const start = (at === -1 ? focused.index : at) + (focused.isBefore ? 1 : 0);
    const near = focused.id ? [...all.slice(start), ...all.slice(0, start).toReversed()] : [];
    return near.flatMap((row) => row.querySelector<HTMLElement>(rowControls) ?? [])[0] ?? heading;
  };
  const { enter, leave } = createFocusReturn(
    () => panel,
    () => [ids(), states(), canReadAll(), hasEarlier()],
    nearest,
  );
  createMovedFocus(ids);
  createEffect(
    () => props.isOpen,
    (isOpen) => {
      if (!isOpen) return;
      session.hold(untrack(items));
      return session.release;
    },
  );

  const showNew = () => {
    session.hold(items());
    flush();
    (rows()[0]?.querySelector<HTMLElement>(rowControls) ?? heading).focus();
  };

  const open = (id: string, event: MouseEvent) => {
    const details = changeFrom("link-press", event) as LinkPressDetails;
    props.settings.onOpen?.(id, details);
    if (details.canceled) return event.preventDefault();
    if (props.settings.onReadChange && states().get(id)?.isUnread)
      void source.setUnread(id, false, "link-press", event);
    if (!isNewTab(event)) props.onOpened?.(event);
  };

  return (
    <div
      {...props.root}
      ref={[
        props.root?.ref,
        (element: HTMLDivElement) => {
          panel = element;
          if (props.root) source.attach(element);
        },
      ]}
      class={["culmen-notification-center", props.root?.class]}
      onFocusIn={(event) => {
        const index = rows().findIndex((row) => row.contains(event.target));
        focused = { id: ids()[index] ?? "", index, isBefore: false };
        enter(event);
      }}
      onFocusOut={leave}
    >
      <div class="culmen-notification-center__header">
        <Heading
          ref={heading}
          class="culmen-notification-center__name"
          id={props.titleId}
          level={level()}
          size="sm"
          tabindex="-1"
        >
          {title()}
        </Heading>
        <Show when={canReadAll()}>
          <Button
            class="culmen-notification-center__read-all"
            variant="ghost"
            size="sm"
            onClick={(event) => void source.readAll(event)}
          >
            {t("notificationCenter.readAll")}
          </Button>
        </Show>
        <Show when={settingsHref()}>
          <a
            class="culmen-button culmen-icon-button culmen-notification-center__settings"
            data-variant="ghost"
            data-size="sm"
            href={settingsHref()}
            title={t("notificationCenter.settings")}
            aria-label={t("notificationCenter.settings")}
          >
            <Icon icon={settingsIcon} size="sm" decorative />
          </a>
        </Show>
      </div>
      <Show when={source.readAllRefusal()}>
        {(refusal) => (
          <p class="culmen-notification-center__problem">{refusalText(refusal(), t)}</p>
        )}
      </Show>
      <Show when={split().waiting.length > 0}>
        <Button
          class="culmen-notification-center__new"
          variant="outline"
          size="sm"
          onClick={showNew}
        >
          {t("notificationCenter.showNew", { count: split().waiting.length })}
        </Button>
      </Show>
      <LoadState
        class="culmen-notification-center__body"
        label={title()}
        status={props.settings.status ?? "done"}
        empty={items().length === 0}
        onRetry={props.settings.onRetry}
        headingLevel={groupLevel()}
        emptyState={
          <p class="culmen-notification-center__empty">
            {props.settings.empty ?? t("notificationCenter.empty")}
          </p>
        }
      >
        <For each={sections()} keyed={({ key }) => key}>
          {(section) => {
            const id = () => `${prefix}-${section().key}`;
            return (
              <div class="culmen-notification-center__group">
                <Show when={section().label}>
                  <Heading
                    class="culmen-notification-center__day"
                    id={id()}
                    level={groupLevel()}
                    size="sm"
                  >
                    <time datetime={section().dateTime}>{section().label}</time>
                  </Heading>
                </Show>
                <ul
                  class="culmen-notification-center__list"
                  role="list"
                  aria-labelledby={section().label ? id() : undefined}
                >
                  <For each={section().rows} keyed={(row) => row.event.id}>
                    {(row) => {
                      const state = createMemo<ItemState>((last) =>
                        keepEqual(last, states().get(row().event.id) ?? last!),
                      );
                      return (
                        <Row
                          item={row().event}
                          state={state()}
                          clock={row().label}
                          dateTime={row().dateTime}
                          t={t}
                          canMark={props.settings.onReadChange !== undefined}
                          canAct={props.settings.onAction !== undefined}
                          onOpen={open}
                          onMark={(marked, isUnread, event) =>
                            void source.setUnread(marked, isUnread, "toggle-press", event)
                          }
                          onAct={source.act}
                        />
                      );
                    }}
                  </For>
                </ul>
              </div>
            );
          }}
        </For>
        <Show when={hasEarlier()}>
          <Button
            class="culmen-notification-center__load-more"
            variant="outline"
            size="sm"
            loading={props.settings.status === "running"}
            onClick={() => {
              focused = { id: ids().at(-1) ?? "", index: ids().length - 1, isBefore: true };
              props.settings.onLoadMore?.();
            }}
          >
            {t("notificationCenter.earlier")}
          </Button>
        </Show>
      </LoadState>
    </div>
  );
}

function List(props: NotificationCenterListProps) {
  const source = createSource(props);
  const titleId = createUniqueId();
  const rest = omit(props, ...sourceProps);
  return (
    <Source value={source}>
      <Panel settings={props} titleId={titleId} isOpen root={rest} />
    </Source>
  );
}

function Center(props: NotificationCenterProps) {
  const source = createSource(props);
  const { t, locale, title, unread } = source;
  const titleId = createUniqueId();
  const rest = omit(props, ...sourceProps, "open", "defaultOpen", "onOpenChange", "class", "ref");
  const [ownOpen, setOwnOpen] = createSignal(untrack(() => props.defaultOpen ?? false));
  const isOpen = () => props.open ?? ownOpen();
  const hint = createHint(() => (isOpen() ? undefined : title()));
  return (
    <Source value={source}>
      <Popover.Root
        open={isOpen()}
        onOpenChange={(open, details) => {
          props.onOpenChange?.(open, details);
          if (!details.canceled) setOwnOpen(open);
        }}
      >
        <Popover.Trigger
          variant="ghost"
          size="sm"
          {...rest}
          ref={[props.ref, hint.ref, source.attach]}
          class={["culmen-notification-center__trigger", props.class]}
        >
          <span class="culmen-button__label">
            <VisuallyHidden>{describeTrigger(title(), unread(), t)}</VisuallyHidden>
            <Icon icon={notificationIcon} size="sm" decorative />
            <Show when={unread() > 0}>
              <span class="culmen-notification-center__count" aria-hidden="true">
                {unreadBadge(unread(), locale(), highestBadge)}
              </span>
            </Show>
          </span>
        </Popover.Trigger>
        {hint.view()}
        <Popover.Content
          class="culmen-notification-center__popover"
          align="end"
          aria-labelledby={titleId}
        >
          <Panel
            settings={props}
            titleId={titleId}
            isOpen={isOpen()}
            onOpened={(event) => {
              const details = changeFrom("close-press", event) as OpenChange;
              props.onOpenChange?.(false, details);
              if (!details.canceled) setOwnOpen(false);
            }}
          />
        </Popover.Content>
      </Popover.Root>
    </Source>
  );
}

export const NotificationCenter = Object.assign(Center, { List });

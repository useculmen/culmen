import {
  chatWidgetMessages,
  chatWidgetNews,
  unreadBadge,
  type ChangeDetails,
  type ChatWidgetNews,
  type ChatWidgetOpenReason,
  type ChatWidgetView,
  type SpecProps,
} from "@culmen/core";
import { enterChatPanel, leaveChatPanel, watchChatPanel } from "@culmen/core/controls";
import type spec from "@culmen/core/specs/chat-widget";
import {
  arrowLeftIcon,
  chevronDownIcon,
  closeIcon,
  maximizeIcon,
  messageIcon,
  minimizeIcon,
  sidebarRightIcon,
  type IconSource,
} from "@culmen/icons";
import type { JSX } from "@solidjs/web";
import {
  children,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  merge,
  omit,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import { changeFrom } from "../change.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu, type MenuAction } from "../menu/action-menu.tsx";
import { ScrollBody } from "../scroll-body.tsx";
import { isShown } from "../shown.ts";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";

export type { ChatWidgetView } from "@culmen/core";

type ChatWidgetSpecProps = SpecProps<typeof spec>;

export type ChatWidgetAlign = NonNullable<ChatWidgetSpecProps["align"]>;

export interface ChatWidgetAction extends MenuAction {
  icon: IconSource;
}

export interface ChatWidgetProps
  extends
    ChatWidgetSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ChatWidgetSpecProps | "title" | "popover"> {
  title: string;
  description?: JSX.Element;
  media?: JSX.Element;
  footer?: JSX.Element;
  actions?: readonly ChatWidgetAction[];
  onBack?: ((event: MouseEvent) => void) | undefined;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails<ChatWidgetOpenReason>) => void;
  view?: ChatWidgetView;
  defaultView?: ChatWidgetView;
  onViewChange?: (view: ChatWidgetView, details: ChangeDetails<"trigger-press">) => void;
  expandable?: boolean;
  dockable?: boolean;
  unread?: number;
  greeting?: string | undefined;
  onGreetingDismiss?: () => void;
  launcherLabel?: string;
  launcherIcon?: IconSource;
}

function Content(props: { children: JSX.Element; footer: JSX.Element }) {
  const footer = children(() => props.footer);
  return (
    <>
      <ScrollBody part="culmen-chat-widget__body">{props.children}</ScrollBody>
      <Show when={isShown(footer())}>
        <div class="culmen-chat-widget__footer">{footer()}</div>
      </Show>
    </>
  );
}

export function ChatWidget(props: ChatWidgetProps) {
  const merged = merge(
    {
      align: "end",
      expandable: true,
      dockable: false,
      unread: 0,
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "align",
    "title",
    "description",
    "media",
    "footer",
    "actions",
    "onBack",
    "open",
    "defaultOpen",
    "onOpenChange",
    "view",
    "defaultView",
    "onViewChange",
    "expandable",
    "dockable",
    "unread",
    "greeting",
    "onGreetingDismiss",
    "launcherLabel",
    "launcherIcon",
    "class",
    "children",
    "ref",
  );
  const { t, locale } = useMessages(chatWidgetMessages);
  const id = createUniqueId();
  const description = children(() => merged.description);
  const media = children(() => merged.media);
  const [ownOpen, setOwnOpen] = createSignal(untrack(() => props.defaultOpen ?? false));
  const [ownView, setOwnView] = createSignal<ChatWidgetView>(
    untrack(() => props.defaultView ?? "corner"),
  );
  const [dismissed, setDismissed] = createSignal<string>();
  let root!: HTMLDivElement;
  let panel!: HTMLDivElement;
  let launcher!: HTMLButtonElement;
  let opener: HTMLElement | undefined;

  const open = createMemo(() => merged.open ?? ownOpen());
  const view = createMemo(() => merged.view ?? ownView());
  const isLarge = () => view() === "large";
  const visited = createMemo<boolean>((before) => before || open());
  const greeting = createMemo(() =>
    !open() && merged.greeting && merged.greeting !== dismissed() ? merged.greeting : undefined,
  );
  const actionCount = () => merged.actions?.length ?? 0;
  const launcherName = () => merged.launcherLabel ?? merged.title;
  const unreadName = () => t("chatWidget.unread", { label: launcherName(), count: merged.unread });

  const news = createMemo<ChatWidgetNews>((last) =>
    chatWidgetNews(last, {
      isOpen: open(),
      unread: merged.unread,
      greeting: greeting(),
      unreadText: unreadName(),
    }),
  );

  const changeOpen = (next: boolean, reason: ChatWidgetOpenReason, event: Event) => {
    const details = changeFrom(reason, event);
    merged.onOpenChange?.(next, details);
    if (!details.canceled) setOwnOpen(next);
  };
  const changeView = (next: ChatWidgetView, event: Event) => {
    const details = changeFrom("trigger-press", event);
    merged.onViewChange?.(next, details);
    if (!details.canceled) setOwnView(next);
  };

  onSettled(() => root.showPopover());

  let wasOpen: boolean | undefined;
  createEffect(open, (now) => {
    const before = wasOpen;
    wasOpen = now;
    if (!now) {
      if (before) leaveChatPanel(panel, launcher, opener);
      return;
    }
    setDismissed(untrack(() => merged.greeting));
    if (before === false) opener = enterChatPanel(panel);
    return watchChatPanel(panel, (event) => changeOpen(false, "escape-key", event));
  });

  return (
    <div
      {...rest}
      ref={[merged.ref, (element: HTMLDivElement) => (root = element)]}
      class={["culmen-chat-widget", merged.class]}
      popover="manual"
      data-align={merged.align}
      data-view={view()}
      data-open={open() ? "" : undefined}
    >
      <div
        ref={panel}
        class="culmen-chat-widget__panel"
        id={`${id}-panel`}
        role="dialog"
        tabindex="-1"
        aria-labelledby={`${id}-title`}
        aria-describedby={isShown(description()) ? `${id}-description` : undefined}
      >
        <div class="culmen-chat-widget__header">
          <Show when={merged.onBack}>
            <IconButton
              class="culmen-chat-widget__back"
              icon={arrowLeftIcon}
              size="sm"
              aria-label={t("chatWidget.back")}
              onClick={(event) => merged.onBack?.(event)}
            />
          </Show>
          <Show when={isShown(media())}>
            <span class="culmen-chat-widget__media">{media()}</span>
          </Show>
          <div class="culmen-chat-widget__heading">
            <h2 class="culmen-chat-widget__title" id={`${id}-title`}>
              {merged.title}
            </h2>
            <Show when={isShown(description())}>
              <p class="culmen-chat-widget__description" id={`${id}-description`}>
                {description()}
              </p>
            </Show>
          </div>
          <Show when={actionCount() > 0}>
            <div
              class="culmen-chat-widget__actions"
              role="group"
              aria-label={t("chatWidget.actions")}
              data-collapsible={actionCount() > 1 ? "" : undefined}
            >
              <For each={merged.actions} keyed={(action) => action.id}>
                {(action) => (
                  <IconButton
                    class="culmen-chat-widget__action"
                    icon={action().icon}
                    size="sm"
                    aria-label={action().label}
                    disabled={action().disabled ?? false}
                    onClick={(event) => action().onSelect(event, event.currentTarget)}
                  />
                )}
              </For>
              <Show when={actionCount() > 1}>
                <ActionMenu
                  class="culmen-chat-widget__more"
                  aria-label={t("chatWidget.more")}
                  items={merged.actions!}
                />
              </Show>
            </div>
          </Show>
          <Show when={merged.dockable}>
            <IconButton
              class="culmen-chat-widget__dock"
              icon={sidebarRightIcon}
              size="sm"
              aria-label={t(view() === "side" ? "chatWidget.toCorner" : "chatWidget.dock")}
              onClick={(event) => changeView(view() === "side" ? "corner" : "side", event)}
            />
          </Show>
          <Show when={merged.expandable}>
            <IconButton
              class="culmen-chat-widget__expand"
              icon={isLarge() ? minimizeIcon : maximizeIcon}
              size="sm"
              aria-label={t(isLarge() ? "chatWidget.toCorner" : "chatWidget.expand")}
              onClick={(event) => changeView(isLarge() ? "corner" : "large", event)}
            />
          </Show>
          <IconButton
            class="culmen-chat-widget__minimize"
            icon={chevronDownIcon}
            size="sm"
            aria-label={t("chatWidget.minimize")}
            onClick={(event) => changeOpen(false, "close-press", event)}
          />
        </div>
        <Show when={visited()}>
          <Content footer={merged.footer}>{merged.children}</Content>
        </Show>
      </div>
      <Show when={greeting()}>
        {(text) => (
          <div class="culmen-chat-widget__greeting">
            <button
              class="culmen-chat-widget__greeting-text"
              type="button"
              onClick={(event) => changeOpen(true, "greeting-press", event)}
            >
              {text()}
            </button>
            <IconButton
              class="culmen-chat-widget__dismiss"
              icon={closeIcon}
              size="sm"
              aria-label={t("chatWidget.dismiss")}
              onClick={() => {
                setDismissed(text());
                merged.onGreetingDismiss?.();
                launcher.focus();
              }}
            />
          </div>
        )}
      </Show>
      <button
        ref={launcher}
        class="culmen-chat-widget__launcher"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open() ? "true" : "false"}
        aria-controls={`${id}-panel`}
        onClick={(event) => changeOpen(true, "trigger-press", event)}
      >
        <Icon icon={merged.launcherIcon ?? messageIcon} decorative />
        <VisuallyHidden>{merged.unread > 0 ? unreadName() : launcherName()}</VisuallyHidden>
        <Show when={merged.launcherLabel}>
          <span class="culmen-chat-widget__launcher-label" aria-hidden="true">
            {merged.launcherLabel}
          </span>
        </Show>
        <Show when={merged.unread > 0}>
          <span class="culmen-chat-widget__unread" aria-hidden="true">
            {unreadBadge(merged.unread, locale())}
          </span>
        </Show>
      </button>
      <LiveRegion>{news().says}</LiveRegion>
    </div>
  );
}

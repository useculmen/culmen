"use client";

import {
  chatWidgetMessages,
  chatWidgetNews,
  unreadBadge,
  type ChatWidgetOpenReason,
  type ChatWidgetView,
} from "@culmen/core";
import { changeFrom, enterChatPanel, leaveChatPanel, watchChatPanel } from "@culmen/core/controls";
import {
  arrowLeftIcon,
  chevronDownIcon,
  closeIcon,
  maximizeIcon,
  messageIcon,
  minimizeIcon,
  sidebarRightIcon,
} from "@culmen/icons";
import {
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import { ScrollBody } from "../scroll-body.tsx";
import { VisuallyHidden } from "../visually-hidden/visually-hidden.tsx";
import type { ChatWidgetAction, ChatWidgetProps } from "./types.ts";

function Actions({ actions }: { actions: readonly ChatWidgetAction[] }) {
  const { t } = useMessages(chatWidgetMessages);
  const isCollapsible = actions.length > 1;
  return (
    <div
      className="culmen-chat-widget__actions"
      role="group"
      aria-label={t("chatWidget.actions")}
      data-collapsible={isCollapsible ? "" : undefined}
    >
      {actions.map(({ id, label, icon, disabled = false, onSelect }) => (
        <IconButton
          key={id}
          className="culmen-chat-widget__action"
          icon={icon}
          size="sm"
          aria-label={label}
          disabled={disabled}
          onClick={(event) => onSelect(event.nativeEvent, event.currentTarget)}
        />
      ))}
      {isCollapsible && (
        <ActionMenu
          className="culmen-chat-widget__more"
          aria-label={t("chatWidget.more")}
          items={actions}
        />
      )}
    </div>
  );
}

export function ChatWidget({
  align = "end",
  title,
  description,
  media,
  footer,
  actions = [],
  onBack,
  open: givenOpen,
  defaultOpen = false,
  onOpenChange,
  view: givenView,
  defaultView = "corner",
  onViewChange,
  expandable = true,
  dockable = false,
  unread = 0,
  greeting: givenGreeting,
  onGreetingDismiss,
  launcherLabel,
  launcherIcon = messageIcon,
  className,
  children,
  ref,
  ...rest
}: ChatWidgetProps) {
  const { t, locale } = useMessages(chatWidgetMessages);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement>(undefined);
  const wasOpen = useRef<boolean>(undefined);
  const attach = useMemo(() => mergeRefs<HTMLDivElement | null>(root, ref), [ref]);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [ownView, setOwnView] = useState(defaultView);
  const [dismissed, setDismissed] = useState<string>();
  const open = givenOpen ?? ownOpen;
  const view = givenView ?? ownView;
  const isLarge = view === "large";
  const [isVisited, setVisited] = useState(open);
  if (open && !isVisited) setVisited(true);
  const [lastOpen, setLastOpen] = useState(false);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) setDismissed(givenGreeting);
  }

  const greeting =
    !open && givenGreeting && givenGreeting !== dismissed ? givenGreeting : undefined;
  const launcherName = launcherLabel ?? title;
  const unreadText = t("chatWidget.unread", { label: launcherName, count: unread });
  const [news, setNews] = useState(() =>
    chatWidgetNews(undefined, { isOpen: open, unread, greeting, unreadText }),
  );
  const nextNews = chatWidgetNews(news, { isOpen: open, unread, greeting, unreadText });
  if (
    nextNews.says !== news.says ||
    nextNews.unread !== news.unread ||
    nextNews.greeting !== news.greeting
  )
    setNews(nextNews);

  const changeOpen = (next: boolean, reason: ChatWidgetOpenReason, event: Event) => {
    const details = changeFrom(reason, event);
    onOpenChange?.(next, details);
    if (!details.canceled) setOwnOpen(next);
  };
  const changeView = (next: ChatWidgetView, event: MouseEvent) => {
    const details = changeFrom("trigger-press", event.nativeEvent);
    onViewChange?.(next, details);
    if (!details.canceled) setOwnView(next);
  };
  const escape = useEffectEvent((event: KeyboardEvent) => {
    changeOpen(false, "escape-key", event);
  });

  useLayoutEffect(() => {
    const element = root.current!;
    element.showPopover();
    return () => element.hidePopover();
  }, []);

  useLayoutEffect(() => {
    const before = wasOpen.current;
    wasOpen.current = open;
    if (!open) {
      if (before) leaveChatPanel(panel.current!, launcher.current!, opener.current);
      return;
    }
    if (before === false) opener.current = enterChatPanel(panel.current!);
    return watchChatPanel(panel.current!, (event) => escape(event));
  }, [open]);

  const hasDescription = present(description);
  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-chat-widget", className)}
      popover="manual"
      data-align={align}
      data-view={view}
      data-open={open ? "" : undefined}
    >
      <div
        ref={panel}
        className="culmen-chat-widget__panel"
        id={`${id}-panel`}
        role="dialog"
        tabIndex={-1}
        aria-labelledby={`${id}-title`}
        aria-describedby={hasDescription ? `${id}-description` : undefined}
      >
        <div className="culmen-chat-widget__header">
          {onBack && (
            <IconButton
              className="culmen-chat-widget__back"
              icon={arrowLeftIcon}
              size="sm"
              aria-label={t("chatWidget.back")}
              onClick={onBack}
            />
          )}
          {present(media) && <span className="culmen-chat-widget__media">{media}</span>}
          <div className="culmen-chat-widget__heading">
            <h2 className="culmen-chat-widget__title" id={`${id}-title`}>
              {title}
            </h2>
            {hasDescription && (
              <p className="culmen-chat-widget__description" id={`${id}-description`}>
                {description}
              </p>
            )}
          </div>
          {actions.length > 0 && <Actions actions={actions} />}
          {dockable && (
            <IconButton
              className="culmen-chat-widget__dock"
              icon={sidebarRightIcon}
              size="sm"
              aria-label={t(view === "side" ? "chatWidget.toCorner" : "chatWidget.dock")}
              onClick={(event) => changeView(view === "side" ? "corner" : "side", event)}
            />
          )}
          {expandable && (
            <IconButton
              className="culmen-chat-widget__expand"
              icon={isLarge ? minimizeIcon : maximizeIcon}
              size="sm"
              aria-label={t(isLarge ? "chatWidget.toCorner" : "chatWidget.expand")}
              onClick={(event) => changeView(isLarge ? "corner" : "large", event)}
            />
          )}
          <IconButton
            className="culmen-chat-widget__minimize"
            icon={chevronDownIcon}
            size="sm"
            aria-label={t("chatWidget.minimize")}
            onClick={(event) => changeOpen(false, "close-press", event.nativeEvent)}
          />
        </div>
        {isVisited && (
          <>
            <ScrollBody part="culmen-chat-widget__body">{children}</ScrollBody>
            {present(footer) && <div className="culmen-chat-widget__footer">{footer}</div>}
          </>
        )}
      </div>
      {greeting && (
        <div className="culmen-chat-widget__greeting">
          <button
            className="culmen-chat-widget__greeting-text"
            type="button"
            onClick={(event) => changeOpen(true, "greeting-press", event.nativeEvent)}
          >
            {greeting}
          </button>
          <IconButton
            className="culmen-chat-widget__dismiss"
            icon={closeIcon}
            size="sm"
            aria-label={t("chatWidget.dismiss")}
            onClick={() => {
              setDismissed(greeting);
              onGreetingDismiss?.();
              launcher.current?.focus();
            }}
          />
        </div>
      )}
      <button
        ref={launcher}
        className="culmen-chat-widget__launcher"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={(event) => changeOpen(true, "trigger-press", event.nativeEvent)}
      >
        <Icon icon={launcherIcon} decorative />
        <VisuallyHidden>{unread > 0 ? unreadText : launcherName}</VisuallyHidden>
        {launcherLabel && (
          <span className="culmen-chat-widget__launcher-label" aria-hidden="true">
            {launcherLabel}
          </span>
        )}
        {unread > 0 && (
          <span className="culmen-chat-widget__unread" aria-hidden="true">
            {unreadBadge(unread, locale)}
          </span>
        )}
      </button>
      <LiveRegion>{news.says}</LiveRegion>
    </div>
  );
}

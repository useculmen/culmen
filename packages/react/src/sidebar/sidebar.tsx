"use client";

import { sidebarMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { useShortcut, useShortcutHint } from "@ui-sdk/react/shortcuts";
import { use, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { classes } from "../classes.ts";
import { Content as DrawerContent, Root as DrawerRoot } from "../drawer/drawer.tsx";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import { SectionHandleContext } from "./section-handle.ts";
import {
  CollapsibleContext,
  createSidebarActions,
  ProviderContext,
  useProvider,
} from "./sidebar-state.ts";
import type {
  SidebarGroupProps,
  SidebarInsetProps,
  SidebarMenuItemProps,
  SidebarMenuProps,
  SidebarPartProps,
  SidebarProviderProps,
  SidebarRailProps,
  SidebarRootProps,
  SidebarTriggerProps,
} from "./types.ts";

export function Provider({
  open: givenOpen,
  defaultOpen = true,
  onOpenChange,
  shortcut = "mod+b",
  className,
  ref,
  ...rest
}: SidebarProviderProps) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [narrow, setNarrow] = useState(false);
  const [openNarrow, setOwnOpenNarrow] = useState(false);
  const open = givenOpen ?? ownOpen;
  const panelId = useId();
  const [{ follow, actions }] = useState(() => createSidebarActions(setOwnOpen, setOwnOpenNarrow));
  useLayoutEffect(() => follow({ open, narrow, openNarrow, onOpenChange }));
  const state = useMemo(
    () => ({ open, narrow, openNarrow, panelId, shortcut, ...actions }),
    [open, narrow, openNarrow, panelId, shortcut, actions],
  );
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  useLayoutEffect(() => {
    const element = root.current!;
    const style = getComputedStyle(element);
    const breakpoint =
      Number.parseFloat(style.getPropertyValue("--culmen-sidebar-breakpoint")) *
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const width =
      element.clientWidth -
      Number.parseFloat(style.paddingInlineStart) -
      Number.parseFloat(style.paddingInlineEnd);
    setNarrow(width > 0 && width < breakpoint);
    const observer = new ResizeObserver(([entry]) =>
      flushSync(() => setNarrow((entry?.contentRect.width ?? Infinity) < breakpoint)),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useShortcut(shortcut, (event) => actions.toggle(changeFrom("shortcut", event)));
  return (
    <ProviderContext value={state}>
      <div
        {...rest}
        ref={attach}
        className={classes("culmen-sidebar-provider", className)}
        data-state={open ? "expanded" : "collapsed"}
      />
    </ProviderContext>
  );
}

export function Root({
  side = "start",
  variant = "sidebar",
  collapsible = "offcanvas",
  "aria-label": givenLabel,
  className,
  children,
  ...rest
}: SidebarRootProps) {
  const { t } = useMessages(sidebarMessages);
  const { open, narrow, openNarrow, setOpenNarrow, finalFocus, panelId } =
    useProvider("Sidebar.Root");
  const label = givenLabel ?? t("sidebar.label");
  const isDrawn = narrow && collapsible !== "none";
  const panel = (
    <nav
      {...rest}
      aria-label={label}
      id={panelId}
      className={classes("culmen-sidebar", className)}
      data-side={side}
      data-variant={isDrawn ? "sidebar" : variant}
      data-collapsible={isDrawn ? "none" : collapsible}
      data-state={isDrawn || open || collapsible === "none" ? "expanded" : "collapsed"}
      data-narrow={isDrawn ? "" : undefined}
    >
      <div className="culmen-sidebar__panel">{children}</div>
    </nav>
  );
  return (
    <CollapsibleContext value={collapsible}>
      {isDrawn ? (
        <DrawerRoot
          side={side === "start" ? "left" : "right"}
          open={openNarrow}
          onOpenChange={(next) => setOpenNarrow(next)}
        >
          <DrawerContent
            className="culmen-sidebar__drawer"
            aria-label={label}
            finalFocus={finalFocus}
          >
            {panel}
          </DrawerContent>
        </DrawerRoot>
      ) : (
        panel
      )}
    </CollapsibleContext>
  );
}

export function Trigger({ label, className, onClick, ...rest }: SidebarTriggerProps) {
  const { t } = useMessages(sidebarMessages);
  const { open, narrow, openNarrow, panelId, shortcut, toggle } = useProvider("Sidebar.Trigger");
  const hint = useShortcutHint(shortcut ?? "");
  return (
    <button
      type="button"
      {...rest}
      className={classes("culmen-sidebar__trigger", className)}
      aria-controls={panelId}
      aria-expanded={narrow ? openNarrow : open}
      aria-keyshortcuts={shortcut ? hint.ariaKeyshortcuts : undefined}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggle(changeFrom("trigger-press", event.nativeEvent));
      }}
    >
      <span className="culmen-sidebar__label">{label ?? t("sidebar.trigger")}</span>
    </button>
  );
}

export function Rail({ className, onClick, ...rest }: SidebarRailProps) {
  const { open, setOpen } = useProvider("Sidebar.Rail");
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      {...rest}
      className={classes("culmen-sidebar__rail", className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setOpen(!open, changeFrom("trigger-press", event.nativeEvent));
      }}
    />
  );
}

export function Header({ className, ...rest }: SidebarPartProps) {
  return <div {...rest} className={classes("culmen-sidebar__header", className)} />;
}

export function Content({ className, ...rest }: SidebarPartProps) {
  return <div {...rest} className={classes("culmen-sidebar__content", className)} />;
}

export function Footer({ className, ...rest }: SidebarPartProps) {
  return <div {...rest} className={classes("culmen-sidebar__footer", className)} />;
}

export function ItemActions({ className, ...rest }: SidebarPartProps) {
  return <div {...rest} className={classes("culmen-sidebar__actions", className)} />;
}

export function Group({
  label,
  actions,
  collapsible = false,
  open: givenOpen,
  defaultOpen = true,
  onOpenChange,
  className,
  children,
  ...rest
}: SidebarGroupProps) {
  const labelId = useId();
  const provider = useProvider("Sidebar.Group");
  const isIconOnly = use(CollapsibleContext) === "icon" && !provider.open && !provider.narrow;
  const handle = use(SectionHandleContext);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = !collapsible || (givenOpen ?? ownOpen);
  const heading = collapsible ? (
    <button
      className="culmen-sidebar__group-label"
      id={labelId}
      type="button"
      aria-expanded={open}
      onClick={({ nativeEvent }) => {
        const details = changeFrom("trigger-press", nativeEvent);
        onOpenChange?.(!open, details);
        if (!details.canceled) setOwnOpen(!open);
      }}
    >
      {label}
    </button>
  ) : (
    <div className="culmen-sidebar__group-label" id={labelId}>
      {label}
    </div>
  );
  return (
    <div
      role="group"
      {...rest}
      className={classes("culmen-sidebar__group", className)}
      aria-labelledby={present(label) ? labelId : undefined}
    >
      {present(label) &&
        (handle !== null || present(actions) ? (
          <div className="culmen-sidebar__group-header">
            {heading}
            <div className="culmen-sidebar__group-actions">
              {actions}
              {handle}
            </div>
          </div>
        ) : (
          heading
        ))}
      {(open || isIconOnly) && children}
    </div>
  );
}

export function Menu({ className, ...rest }: SidebarMenuProps) {
  return <ul {...rest} className={classes("culmen-sidebar__menu", className)} />;
}

export function MenuItem({ className, ...rest }: SidebarMenuItemProps) {
  return <li {...rest} className={classes("culmen-sidebar__item", className)} />;
}

export function SubMenu({ className, ...rest }: SidebarMenuProps) {
  return <ul {...rest} className={classes("culmen-sidebar__menu", className)} data-sub="" />;
}

export function Inset({ className, ...rest }: SidebarInsetProps) {
  return <main {...rest} className={classes("culmen-sidebar-inset", className)} />;
}

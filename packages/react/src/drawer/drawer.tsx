"use client";

import { attributeChange, drawerMessages } from "@culmen/core";
import {
  changeFrom,
  drawerFocus,
  drawerHeights,
  ignoreEarlierEnter,
  pressesDrawerGap,
} from "@culmen/core/controls";
import { closeIcon, maximizeIcon, minimizeIcon } from "@culmen/icons";
import {
  Drawer as DrawerRoot,
  DrawerBackdrop as DrawerBackdropPart,
  DrawerClose as DrawerClosePart,
  DrawerContent as DrawerContentPart,
  DrawerDescription as DrawerDescriptionPart,
  DrawerHandle as DrawerHandlePart,
  DrawerTitle as DrawerTitlePart,
  DrawerTrigger as DrawerTriggerPart,
  type SnapPoint,
} from "@ui-sdk/react/drawer";
import {
  createContext,
  use,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
} from "react";
import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import { mergeRefs } from "../refs.ts";
import { ScrollBody } from "../scroll-body.tsx";
import type {
  DrawerBodyProps,
  DrawerCloseProps,
  DrawerContentProps,
  DrawerFooterProps,
  DrawerHandleProps,
  DrawerHeaderProps,
  DrawerRootProps,
  DrawerSize,
  DrawerTextProps,
  DrawerTriggerProps,
} from "./types.ts";

interface Panel {
  size: DrawerSize;
  isExpanded: boolean;
  toggle: (event: MouseEvent) => void;
  heights: (snapPoint: SnapPoint | null) => ReturnType<typeof drawerHeights>;
  isTouch: RefObject<boolean>;
  element: RefObject<HTMLDivElement | null>;
}

const PanelContext = createContext<Panel | null>(null);

function usePanel() {
  const panel = use(PanelContext);
  if (!panel) throw new Error("Drawer parts must be used inside Drawer.Root.");
  return panel;
}

export function Root({
  side = "right",
  size = "md",
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  open,
  onOpenChange,
  snapPoints,
  snapPoint,
  defaultSnapPoint,
  onSnapPointChange,
  ...rest
}: DrawerRootProps) {
  const element = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultExpanded);
  const isExpanded = expanded ?? own;
  const isTouch = useRef(false);
  const [restingPoint, setRestingPoint] = useState<SnapPoint>();
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setOwn(defaultExpanded);
    else setRestingPoint(undefined);
  }
  const startPoint = restingPoint ?? defaultSnapPoint;
  const snaps = isExpanded && snapPoints ? [1] : snapPoints;
  const panel: Panel = {
    size: isExpanded ? "full" : size,
    isExpanded,
    toggle: (event) => {
      const details = changeFrom("trigger-press", event.nativeEvent);
      onExpandedChange?.(!isExpanded, details);
      if (!details.canceled) setOwn(!isExpanded);
    },
    heights: (point) => drawerHeights(side, snaps, point),
    isTouch,
    element,
  };
  return (
    <PanelContext value={panel}>
      <DrawerRoot
        {...rest}
        side={side}
        {...(open !== undefined && { open })}
        {...(snaps && { snapPoints: snaps })}
        {...(snapPoint !== undefined && { snapPoint: isExpanded ? 1 : snapPoint })}
        {...(startPoint !== undefined && { defaultSnapPoint: startPoint })}
        onOpenChange={(next, details) => {
          if (
            details.reason === "outside-press" &&
            pressesDrawerGap(element.current, details.event)
          )
            details.cancel();
          else onOpenChange?.(next, attributeChange(details));
          if (details.canceled) return;
          if (!next) {
            setRestingPoint(undefined);
            return;
          }
          isTouch.current = details.source === "touch";
          setOwn(defaultExpanded);
        }}
        onSnapPointChange={(point, details) => {
          if (isExpanded) return;
          onSnapPointChange?.(point, attributeChange(details));
          if (!details.canceled) setRestingPoint(point);
        }}
      />
    </PanelContext>
  );
}

export function Trigger({ variant, danger, size, className, ...rest }: DrawerTriggerProps) {
  return <DrawerTriggerPart {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

export function Close({ variant, danger, size, className, ...rest }: DrawerCloseProps) {
  return <DrawerClosePart {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

export function Content({ className, initialFocus, ref, style, ...rest }: DrawerContentProps) {
  const { size, heights, isTouch, element } = usePanel();
  const attach = useMemo(
    () => mergeRefs<HTMLDivElement | null>(ignoreEarlierEnter, element, ref),
    [element, ref],
  );
  return (
    <>
      <DrawerBackdropPart className="culmen-drawer__backdrop" />
      <DrawerContentPart
        {...rest}
        ref={attach}
        initialFocus={
          initialFocus ?? (() => element.current && drawerFocus(element.current, isTouch.current))
        }
        className={classes("culmen-drawer", className)}
        data-size={size}
        style={(state) => {
          const given = heights(state.snapPoint);
          return {
            ...(given && {
              blockSize: given.height,
              maxBlockSize: "none",
              "--culmen-drawer-hidden": given.hidden,
            }),
            ...(typeof style === "function" ? style(state) : style),
          };
        }}
      />
    </>
  );
}

export function Header({
  actions = [],
  expandable = false,
  closeLabel,
  className,
  children,
  ...rest
}: DrawerHeaderProps) {
  const { isExpanded, toggle } = usePanel();
  const { t } = useMessages(drawerMessages);
  const closeName = closeLabel ?? t("drawer.close");
  return (
    <div {...rest} className={classes("culmen-drawer__header", className)}>
      <div className="culmen-drawer__bar">
        <div className="culmen-drawer__heading">{children}</div>
        {actions.length > 0 && (
          <div
            className="culmen-drawer__actions"
            role="group"
            aria-label={t("drawer.actions")}
            data-collapsible={actions.length > 2 ? "early" : actions.length > 1 ? "" : undefined}
          >
            {actions.map(({ id, label, icon, disabled = false, onSelect }) => (
              <IconButton
                key={id}
                className="culmen-drawer__action"
                icon={icon}
                size="sm"
                aria-label={label}
                disabled={disabled}
                onClick={(event) => onSelect(event.nativeEvent, event.currentTarget)}
              />
            ))}
            {actions.length > 1 && (
              <ActionMenu
                className="culmen-drawer__more"
                aria-label={t("drawer.more")}
                items={actions}
              />
            )}
          </div>
        )}
        {expandable && (
          <IconButton
            className="culmen-drawer__expand"
            icon={isExpanded ? minimizeIcon : maximizeIcon}
            size="sm"
            aria-label={t(isExpanded ? "drawer.shrink" : "drawer.expand")}
            onClick={toggle}
          />
        )}
        <DrawerClosePart
          render={(attributes) => (
            <IconButton
              {...attributes}
              className="culmen-drawer__dismiss"
              icon={closeIcon}
              size="sm"
              aria-label={closeName}
            />
          )}
        />
      </div>
    </div>
  );
}

export function Body(props: DrawerBodyProps) {
  return <ScrollBody {...props} part="culmen-drawer__body" />;
}

export function Footer({ className, ...rest }: DrawerFooterProps) {
  return <div {...rest} className={classes("culmen-drawer__footer", className)} />;
}

export function Handle({ className, ...rest }: DrawerHandleProps) {
  const { t } = useMessages(drawerMessages);
  return (
    <DrawerHandlePart
      aria-label={t("drawer.resize")}
      {...rest}
      className={classes("culmen-drawer__handle", className)}
    />
  );
}

export function Title({ className, children }: DrawerTextProps) {
  return (
    <DrawerTitlePart className={classes("culmen-drawer__title", className)}>
      {children}
    </DrawerTitlePart>
  );
}

export function Description({ className, children }: DrawerTextProps) {
  return (
    <DrawerDescriptionPart className={classes("culmen-drawer__description", className)}>
      {children}
    </DrawerDescriptionPart>
  );
}

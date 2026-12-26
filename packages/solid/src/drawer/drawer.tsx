import {
  createContext,
  createSignal,
  For,
  merge,
  omit,
  createEffect,
  Show,
  untrack,
  useContext,
  type ComponentProps,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { drawerMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import {
  drawerFocus,
  drawerHeights,
  ignoreEarlierEnter,
  pressesDrawerGap,
} from "@culmen/core/controls";
import { closeIcon, maximizeIcon, minimizeIcon, type IconSource } from "@culmen/icons";
import { withButtonLook, type ButtonLookProps } from "../button/button-look.tsx";
import type spec from "@culmen/core/specs/drawer";
import {
  Drawer as DrawerRootPart,
  DrawerBackdrop as DrawerBackdropPart,
  DrawerClose as DrawerClosePart,
  DrawerContent as DrawerContentPart,
  DrawerDescription as DrawerDescriptionPart,
  DrawerHandle as DrawerHandlePart,
  DrawerTitle as DrawerTitlePart,
  DrawerTrigger as DrawerTriggerPart,
  type SnapPoint,
} from "@ui-sdk/solid/drawer";
import { attributeChanges, changeFrom } from "../change.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu, type MenuAction } from "../menu/action-menu.tsx";
import { ScrollBody, type ScrollBodyProps } from "../scroll-body.tsx";

type DrawerSpecProps = SpecProps<typeof spec>;

export type DrawerSide = NonNullable<DrawerSpecProps["side"]>;

export type DrawerSize = NonNullable<DrawerSpecProps["size"]>;

export interface DrawerRootProps
  extends DrawerSpecProps, Omit<ComponentProps<typeof DrawerRootPart>, "side"> {
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean, details: ChangeDetails) => void;
}

export interface DrawerContentProps extends Omit<
  ComponentProps<typeof DrawerContentPart>,
  "class" | "render"
> {
  class?: string;
}

export type DrawerTriggerProps = ButtonLookProps<ComponentProps<typeof DrawerTriggerPart>>;

export type DrawerCloseProps = ButtonLookProps<ComponentProps<typeof DrawerClosePart>>;

export interface DrawerHandleProps extends Omit<
  ComponentProps<typeof DrawerHandlePart>,
  "class" | "render"
> {
  class?: string;
}

export interface DrawerAction extends MenuAction {
  icon: IconSource;
}

export interface DrawerHeaderProps extends JSX.HTMLAttributes<HTMLDivElement> {
  class?: string;
  actions?: readonly DrawerAction[];
  expandable?: boolean;
  closeLabel?: string;
}

export type DrawerBodyProps = ScrollBodyProps;

export interface DrawerFooterProps extends JSX.HTMLAttributes<HTMLDivElement> {
  class?: string;
}

type DrawerTitleProps = ComponentProps<typeof DrawerTitlePart>;

export interface DrawerTextProps extends Omit<DrawerTitleProps, "class" | "render" | "children"> {
  class?: string;
  children: DrawerTitleProps["children"];
}

interface Panel {
  size: () => DrawerSize;
  expanded: () => boolean;
  toggle: (event: Event) => void;
  heights: (snapPoint: SnapPoint | null) => ReturnType<typeof drawerHeights>;
  isTouch: boolean;
  element: HTMLElement | undefined;
}

const PanelContext = createContext<Panel>();

function Root(props: DrawerRootProps) {
  const merged = merge({ side: "right", size: "md" } as const, props);
  const rest = omit(merged, "size", "expanded", "defaultExpanded", "onExpandedChange");
  const [own, setOwn] = createSignal(untrack(() => props.defaultExpanded ?? false));
  const expanded = () => props.expanded ?? own();
  let restingPoint: SnapPoint | undefined;
  const startAtSize = () => {
    setOwn(props.defaultExpanded ?? false);
  };
  createEffect(
    () => props.open,
    (open) => {
      if (open) startAtSize();
      else restingPoint = undefined;
    },
  );
  const snaps = () => (expanded() && props.snapPoints ? [1] : props.snapPoints);
  const panel: Panel = {
    size: () => (expanded() ? "full" : merged.size),
    expanded,
    toggle: (event) => {
      const next = !expanded();
      const details = changeFrom("trigger-press", event);
      props.onExpandedChange?.(next, details);
      if (!details.canceled) setOwn(next);
    },
    heights: (snapPoint) => drawerHeights(merged.side, snaps(), snapPoint),
    isTouch: false,
    element: undefined,
  };
  const attributed = attributeChanges(rest, "onOpenChange", "onSnapPointChange");
  const root = merge(attributed, {
    get snapPoints() {
      return snaps();
    },
    get defaultSnapPoint() {
      void expanded();
      return restingPoint ?? props.defaultSnapPoint;
    },
    get snapPoint() {
      return expanded() && props.snapPoint !== undefined ? 1 : props.snapPoint;
    },
    onSnapPointChange: ((point, details) => {
      if (untrack(expanded)) return;
      attributed.onSnapPointChange?.(point, details);
      if (!details.canceled) restingPoint = point;
    }) satisfies DrawerRootProps["onSnapPointChange"],
    onOpenChange: ((open, details) => {
      if (details.reason === "outside-press" && pressesDrawerGap(panel.element, details.event))
        details.cancel();
      else attributed.onOpenChange?.(open, details);
      if (details.canceled) return;
      if (!open) {
        restingPoint = undefined;
        return;
      }
      panel.isTouch = details.source === "touch";
      startAtSize();
    }) satisfies DrawerRootProps["onOpenChange"],
  }) as DrawerRootProps;
  return (
    <PanelContext value={panel}>
      <DrawerRootPart {...root} />
    </PanelContext>
  );
}

const Trigger: (props: DrawerTriggerProps) => JSX.Element = withButtonLook(DrawerTriggerPart);

const Close: (props: DrawerCloseProps) => JSX.Element = withButtonLook(DrawerClosePart);

function Content(props: DrawerContentProps) {
  const panel = useContext(PanelContext);
  const rest = omit(props, "class", "initialFocus", "ref", "style");
  const style: DrawerContentProps["style"] = (state) => {
    const own = typeof props.style === "function" ? props.style(state) : props.style;
    const heights = panel.heights(state.snapPoint);
    if (!heights) return own;
    const { height, hidden } = heights;
    if (typeof own === "string")
      return `block-size: ${height}; max-block-size: none; --culmen-drawer-hidden: ${hidden}; ${own}`;
    return {
      "block-size": height,
      "max-block-size": "none",
      "--culmen-drawer-hidden": hidden,
      ...own,
    };
  };
  return (
    <>
      <DrawerBackdropPart class="culmen-drawer__backdrop" />
      <DrawerContentPart
        {...rest}
        ref={[
          ignoreEarlierEnter,
          props.ref,
          (element: HTMLElement) => {
            panel.element = element;
          },
        ]}
        initialFocus={
          props.initialFocus ?? (() => panel.element && drawerFocus(panel.element, panel.isTouch))
        }
        class={["culmen-drawer", props.class]}
        data-size={panel.size()}
        style={style}
      />
    </>
  );
}

function Header(props: DrawerHeaderProps) {
  const panel = useContext(PanelContext);
  const { t } = useMessages(drawerMessages);
  const rest = omit(props, "class", "children", "actions", "expandable", "closeLabel");
  const closeLabel = () => props.closeLabel ?? t("drawer.close");
  const count = () => props.actions?.length ?? 0;
  return (
    <div {...rest} class={["culmen-drawer__header", props.class]}>
      <div class="culmen-drawer__bar">
        <div class="culmen-drawer__heading">{props.children}</div>
        <Show when={count() > 0}>
          <div
            class="culmen-drawer__actions"
            role="group"
            aria-label={t("drawer.actions")}
            data-collapsible={count() > 2 ? "early" : count() > 1 ? "" : undefined}
          >
            <For each={props.actions} keyed={(action) => action.id}>
              {(action) => (
                <IconButton
                  class="culmen-drawer__action"
                  icon={action().icon}
                  size="sm"
                  aria-label={action().label}
                  disabled={action().disabled ?? false}
                  onClick={(event) => action().onSelect(event, event.currentTarget)}
                />
              )}
            </For>
            <Show when={count() > 1}>
              <ActionMenu
                class="culmen-drawer__more"
                aria-label={t("drawer.more")}
                items={props.actions!}
              />
            </Show>
          </div>
        </Show>
        <Show when={props.expandable}>
          <IconButton
            class="culmen-drawer__expand"
            icon={panel.expanded() ? minimizeIcon : maximizeIcon}
            size="sm"
            aria-label={t(panel.expanded() ? "drawer.shrink" : "drawer.expand")}
            onClick={(event) => panel.toggle(event)}
          />
        </Show>
        <DrawerClosePart
          aria-label={closeLabel()}
          render={(attributes) => (
            <IconButton
              {...attributes}
              class="culmen-drawer__dismiss"
              icon={closeIcon}
              size="sm"
              aria-label={closeLabel()}
            />
          )}
        />
      </div>
    </div>
  );
}

function Body(props: DrawerBodyProps) {
  return <ScrollBody {...props} part="culmen-drawer__body" />;
}

function Footer(props: DrawerFooterProps) {
  const rest = omit(props, "class");
  return <div {...rest} class={["culmen-drawer__footer", props.class]} />;
}

function Handle(props: DrawerHandleProps) {
  const { t } = useMessages(drawerMessages);
  const rest = omit(props, "class");
  return (
    <DrawerHandlePart
      aria-label={t("drawer.resize")}
      {...rest}
      class={["culmen-drawer__handle", props.class]}
    />
  );
}

function Title(props: DrawerTextProps) {
  const rest = omit(props, "class");
  return <DrawerTitlePart {...rest} class={["culmen-drawer__title", props.class]} />;
}

function Description(props: DrawerTextProps) {
  const rest = omit(props, "class");
  return <DrawerDescriptionPart {...rest} class={["culmen-drawer__description", props.class]} />;
}

export const Drawer = {
  Root,
  Trigger,
  Content,
  Handle,
  Header,
  Title,
  Description,
  Body,
  Footer,
  Close,
};

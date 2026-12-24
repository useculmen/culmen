import {
  children,
  createContext,
  createMemo,
  createSignal,
  createUniqueId,
  merge,
  omit,
  onSettled,
  Show,
  untrack,
  useContext,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { useShortcut, useShortcutHint } from "@ui-sdk/solid/shortcuts";
import {
  Tooltip as UiTooltip,
  TooltipContent as UiTooltipContent,
  TooltipTrigger as UiTooltipTrigger,
} from "@ui-sdk/solid/tooltip";
import { sidebarMessages, createChange, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/sidebar";
import { Drawer } from "../drawer/drawer.tsx";
import { useMessages } from "../locale/locale.tsx";
import { changeFrom } from "../change.ts";
import { ActionMenu } from "../menu/action-menu.tsx";
import { SectionHandleContext } from "./section-handle.ts";
import { Select, Selection } from "./selection.tsx";

type SidebarSpecProps = SpecProps<typeof spec>;

export type SidebarSide = NonNullable<SidebarSpecProps["side"]>;
export type SidebarVariant = NonNullable<SidebarSpecProps["variant"]>;
export type SidebarCollapsible = NonNullable<SidebarSpecProps["collapsible"]>;

type FinalFocus = () => HTMLElement | null | undefined;

interface ProviderState {
  open: () => boolean;
  setOpen: (open: boolean, details?: ChangeDetails) => void;
  narrow: () => boolean;
  openNarrow: () => boolean;
  setOpenNarrow: (open: boolean, finalFocus?: FinalFocus) => void;
  finalFocus: () => HTMLElement | null;
  toggle: (details?: ChangeDetails) => void;
  panelId: string;
  shortcut: () => string | null;
}

interface RootState {
  collapsible: () => SidebarCollapsible;
}

const ProviderContext = createContext<ProviderState>();
const RootContext = createContext<RootState>();

export function useSidebar() {
  const state = useContext(ProviderContext);
  if (!state) throw new Error("useSidebar must be used inside Sidebar.Provider.");
  return {
    open: state.open,
    setOpen: state.setOpen,
    narrow: state.narrow,
    openNarrow: state.openNarrow,
    setOpenNarrow: state.setOpenNarrow,
    toggle: () => state.toggle(),
  };
}

const provider = (part: string) => {
  const state = useContext(ProviderContext);
  if (!state) throw new Error(`Sidebar.${part} must be used inside Sidebar.Provider.`);
  return state;
};

export interface SidebarProviderProps extends JSX.HTMLAttributes<HTMLDivElement> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  shortcut?: string | null;
  children?: JSX.Element;
}

function Provider(props: SidebarProviderProps) {
  const [ownOpen, setOwnOpen] = createSignal(props.defaultOpen ?? true);
  const [narrow, setNarrow] = createSignal(false);
  const [openNarrow, setOwnOpenNarrow] = createSignal(false);
  let finalFocus: FinalFocus | undefined;
  const setOpenNarrow: ProviderState["setOpenNarrow"] = (next, focus) => {
    finalFocus = next ? undefined : (focus ?? finalFocus);
    setOwnOpenNarrow(next);
  };
  const open = () => props.open ?? ownOpen();
  let requests = 0;
  const setOpen = (next: boolean, details: ChangeDetails = createChange("imperative")) => {
    const request = ++requests;
    props.onOpenChange?.(next, details);
    if (!details.canceled && request === requests) setOwnOpen(next);
  };
  const state: ProviderState = {
    open,
    setOpen,
    narrow,
    openNarrow,
    setOpenNarrow,
    finalFocus: () => finalFocus?.() ?? null,
    toggle: (details) => (narrow() ? setOpenNarrow(!openNarrow()) : setOpen(!open(), details)),
    panelId: createUniqueId(),
    shortcut: () => (props.shortcut === undefined ? "mod+b" : props.shortcut),
  };
  let element!: HTMLDivElement;
  onSettled(() => {
    const style = getComputedStyle(element);
    const breakpoint =
      Number.parseFloat(style.getPropertyValue("--culmen-sidebar-breakpoint")) *
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const observer = new ResizeObserver(([entry]) =>
      setNarrow((entry?.contentRect.width ?? Infinity) < breakpoint),
    );
    observer.observe(element);
    return () => observer.disconnect();
  });
  useShortcut(state.shortcut, (event) => state.toggle(changeFrom("shortcut", event)));
  const rest = omit(props, "open", "defaultOpen", "onOpenChange", "shortcut", "class", "children");
  return (
    <ProviderContext value={state}>
      <div
        {...rest}
        ref={element}
        class={["culmen-sidebar-provider", props.class]}
        data-state={open() ? "expanded" : "collapsed"}
      >
        {props.children}
      </div>
    </ProviderContext>
  );
}

export interface SidebarRootProps
  extends SidebarSpecProps, Omit<JSX.HTMLAttributes<HTMLElement>, keyof SidebarSpecProps> {
  children?: JSX.Element;
}

function Root(props: SidebarRootProps) {
  const { t } = useMessages(sidebarMessages);
  const state = provider("Root");
  const merged = merge(
    {
      side: "start",
      variant: "sidebar",
      collapsible: "offcanvas",
    } as const,
    props,
  );
  const rest = omit(merged, "side", "variant", "collapsible", "class", "children", "aria-label");
  const label = () => merged["aria-label"] ?? t("sidebar.label");
  const drawn = createMemo(() => state.narrow() && merged.collapsible !== "none");
  return (
    <RootContext value={{ collapsible: () => merged.collapsible }}>
      <Show
        when={drawn()}
        fallback={
          <nav
            {...rest}
            aria-label={label()}
            id={state.panelId}
            class={["culmen-sidebar", merged.class]}
            data-side={merged.side}
            data-variant={merged.variant}
            data-collapsible={merged.collapsible}
            data-state={state.open() || merged.collapsible === "none" ? "expanded" : "collapsed"}
          >
            <div class="culmen-sidebar__panel">{merged.children}</div>
          </nav>
        }
      >
        <Drawer.Root
          side={merged.side === "start" ? "left" : "right"}
          open={state.openNarrow()}
          onOpenChange={(open) => state.setOpenNarrow(open)}
        >
          <Drawer.Content
            class="culmen-sidebar__drawer"
            aria-label={label()}
            finalFocus={() => state.finalFocus()}
          >
            <nav
              {...rest}
              aria-label={label()}
              id={state.panelId}
              class={["culmen-sidebar", merged.class]}
              data-side={merged.side}
              data-variant="sidebar"
              data-collapsible="none"
              data-state="expanded"
              data-narrow=""
            >
              <div class="culmen-sidebar__panel">{merged.children}</div>
            </nav>
          </Drawer.Content>
        </Drawer.Root>
      </Show>
    </RootContext>
  );
}

export interface SidebarTriggerProps extends Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> {
  label?: string;
}

function Trigger(props: SidebarTriggerProps) {
  const { t } = useMessages(sidebarMessages);
  const state = provider("Trigger");
  const hint = useShortcutHint(() => state.shortcut() ?? "");
  const rest = omit(props, "label", "class", "onClick");
  return (
    <button
      type="button"
      {...rest}
      class={["culmen-sidebar__trigger", props.class]}
      aria-controls={state.panelId}
      aria-expanded={String(state.narrow() ? state.openNarrow() : state.open()) as "true" | "false"}
      aria-keyshortcuts={state.shortcut() ? hint.ariaKeyshortcuts() : undefined}
      onClick={(event) => {
        if (typeof props.onClick === "function") props.onClick(event);
        if (!event.defaultPrevented) state.toggle(changeFrom("trigger-press", event));
      }}
    >
      <span class="culmen-sidebar__label">{props.label ?? t("sidebar.trigger")}</span>
    </button>
  );
}

function Rail(props: Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  const state = provider("Rail");
  const rest = omit(props, "class");
  return (
    <button
      type="button"
      tabindex="-1"
      aria-hidden="true"
      {...rest}
      class={["culmen-sidebar__rail", props.class]}
      onClick={(event) => state.setOpen(!state.open(), changeFrom("trigger-press", event))}
    />
  );
}

const section =
  (name: string) => (props: JSX.HTMLAttributes<HTMLDivElement> & { children?: JSX.Element }) => {
    const rest = omit(props, "class");
    return <div {...rest} class={[`culmen-sidebar__${name}`, props.class]} />;
  };

const Header = section("header");
const Content = section("content");
const Footer = section("footer");

export interface SidebarGroupProps extends JSX.HTMLAttributes<HTMLDivElement> {
  label?: JSX.Element;
  actions?: JSX.Element;
  collapsible?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  children?: JSX.Element;
}

function Group(props: SidebarGroupProps) {
  const labelId = createUniqueId();
  const state = provider("Group");
  const root = useContext(RootContext);
  const handle = useContext(SectionHandleContext);
  const label = children(() => props.label);
  const actions = children(() => props.actions);
  const [ownOpen, setOwnOpen] = createSignal(untrack(() => props.defaultOpen ?? true));
  const open = () => !props.collapsible || (props.open ?? ownOpen());
  const iconOnly = () => root?.collapsible() === "icon" && !state.open() && !state.narrow();
  const rest = omit(
    props,
    "label",
    "actions",
    "collapsible",
    "open",
    "defaultOpen",
    "onOpenChange",
    "class",
    "children",
  );
  const toggle = (event: Event) => {
    const next = !open();
    const details = changeFrom("trigger-press", event);
    props.onOpenChange?.(next, details);
    if (!details.canceled) setOwnOpen(next);
  };
  const heading = () => (
    <Show
      when={props.collapsible}
      fallback={
        <div class="culmen-sidebar__group-label" id={labelId}>
          {label()}
        </div>
      }
    >
      <button
        class="culmen-sidebar__group-label"
        id={labelId}
        type="button"
        aria-expanded={open() ? "true" : "false"}
        onClick={toggle}
      >
        {label()}
      </button>
    </Show>
  );
  return (
    <div
      role="group"
      {...rest}
      class={["culmen-sidebar__group", props.class]}
      aria-labelledby={label() === undefined ? undefined : labelId}
    >
      <Show when={label() !== undefined}>
        <Show when={handle !== null || actions() !== undefined} fallback={heading()}>
          <div class="culmen-sidebar__group-header">
            {heading()}
            <div class="culmen-sidebar__group-actions">
              {actions()}
              {handle?.()}
            </div>
          </div>
        </Show>
      </Show>
      <Show when={open() || iconOnly()}>{props.children}</Show>
    </div>
  );
}

function Menu(props: JSX.HTMLAttributes<HTMLUListElement> & { children?: JSX.Element }) {
  const rest = omit(props, "class");
  return <ul {...rest} class={["culmen-sidebar__menu", props.class]} />;
}

function MenuItem(props: JSX.LiHTMLAttributes<HTMLLIElement> & { children?: JSX.Element }) {
  const rest = omit(props, "class");
  return <li {...rest} class={["culmen-sidebar__item", props.class]} />;
}

const ItemActions = section("actions");

function SubMenu(props: JSX.HTMLAttributes<HTMLUListElement> & { children?: JSX.Element }) {
  const rest = omit(props, "class");
  return <ul {...rest} class={["culmen-sidebar__menu", props.class]} data-sub="" />;
}

interface EntryProps {
  icon?: JSX.Element;
  badge?: JSX.Element;
  unread?: boolean;
  tooltip?: string;
  children?: JSX.Element;
}

function menuEntry(part: string, tag: "a" | "button") {
  return (props: EntryProps & Record<string, unknown>) => {
    const { t } = useMessages(sidebarMessages);
    const state = provider(part);
    const root = useContext(RootContext);
    const iconOnly = () => root?.collapsible() === "icon" && !state.open() && !state.narrow();
    const tip = () =>
      props.tooltip ?? (typeof props.children === "string" ? props.children : undefined);
    const rest = omit(
      props,
      "icon",
      "badge",
      "unread",
      "tooltip",
      "children",
      "class",
      "current",
      "onClick",
    );
    const element = (attributes: Record<string, unknown>) => {
      const icon = children(() => props.icon);
      const badge = children(() => props.badge);
      const forwarded = omit(attributes, ...(tag === "a" ? (["type"] as const) : []));
      const own = merge(forwarded, {
        get class() {
          return ["culmen-sidebar__entry", props.class as string | undefined];
        },
        get "aria-current"() {
          return props.current ? "page" : undefined;
        },
        get "data-current"() {
          return props.current ? "" : undefined;
        },
        get "data-unread"() {
          return props.unread ? "" : undefined;
        },
        onClick: (event: MouseEvent) => {
          if (typeof props.onClick === "function") props.onClick(event);
          const opensMore =
            tag === "button" &&
            (event.defaultPrevented ||
              props["aria-expanded"] !== undefined ||
              props["aria-haspopup"] !== undefined);
          if (state.narrow() && !opensMore) state.setOpenNarrow(false);
          if (typeof attributes.onClick === "function") attributes.onClick(event);
        },
      });
      const inner = (
        <>
          <Show when={icon() !== undefined}>
            <span class="culmen-sidebar__icon" aria-hidden="true">
              {icon()}
            </span>
          </Show>
          <span class="culmen-sidebar__label">{props.children}</span>
          <Show when={badge() !== undefined}>
            <span class="culmen-sidebar__badge">{badge()}</span>
          </Show>
          <Show when={props.unread}>
            <span class="culmen-sidebar__unread" role="img" aria-label={t("sidebar.unread")} />
          </Show>
        </>
      );
      return tag === "a" ? (
        <a {...(own as JSX.AnchorHTMLAttributes<HTMLAnchorElement>)}>{inner}</a>
      ) : (
        <button type="button" {...(own as JSX.ButtonHTMLAttributes<HTMLButtonElement>)}>
          {inner}
        </button>
      );
    };
    return (
      <Show when={iconOnly() && tip() !== undefined} fallback={element(rest)}>
        <UiTooltip type="label">
          <UiTooltipTrigger {...rest} render={(attributes) => element(attributes)} />
          <UiTooltipContent class="culmen-tooltip" side="right" sideOffset={8}>
            {tip()}
          </UiTooltipContent>
        </UiTooltip>
      </Show>
    );
  };
}

export type SidebarLinkProps = EntryProps &
  Omit<JSX.AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "aria-current"> & {
    current?: boolean;
  };

export type SidebarButtonProps = EntryProps &
  Omit<JSX.ButtonHTMLAttributes<HTMLButtonElement>, "children">;

const MenuLink = menuEntry("MenuLink", "a") as (props: SidebarLinkProps) => JSX.Element;
const MenuButton = menuEntry("MenuButton", "button") as (props: SidebarButtonProps) => JSX.Element;

function Inset(props: JSX.HTMLAttributes<HTMLElement> & { children?: JSX.Element }) {
  const rest = omit(props, "class");
  return <main {...rest} class={["culmen-sidebar-inset", props.class]} />;
}

export const Sidebar = {
  Provider,
  Root,
  Trigger,
  Rail,
  Header,
  Content,
  Footer,
  Group,
  Menu,
  MenuItem,
  MenuLink,
  MenuButton,
  SubMenu,
  ItemActions,
  ItemMenu: ActionMenu,
  Selection,
  Select,
  Inset,
};

"use client";

import { sidebarMessages } from "@culmen/core";
import { useContext, useMemo, type ReactNode, type Ref } from "react";
import { classes } from "../classes.ts";
import { useHint } from "../icon-button/hint.tsx";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import { CollapsibleContext, useProvider } from "./sidebar-state.ts";
import type { SidebarButtonProps, SidebarEntryProps, SidebarLinkProps } from "./types.ts";

const beside = { side: "right", sideOffset: 8 } as const;

function useEntry<E extends HTMLElement>(
  tooltip: string | undefined,
  label: ReactNode,
  ref: Ref<E> | undefined,
) {
  const { open, narrow, setOpenNarrow } = useProvider("An entry");
  const isIconOnly = useContext(CollapsibleContext) === "icon" && !open && !narrow;
  const text = tooltip ?? (typeof label === "string" ? label : undefined);
  const { anchor, tip } = useHint<E>(isIconOnly ? text : undefined, beside);
  const attach = useMemo(() => mergeRefs(anchor, ref), [anchor, ref]);
  return { attach, tip, name: isIconOnly ? tooltip : undefined, narrow, setOpenNarrow };
}

function Inside({ icon, badge, unread, children }: SidebarEntryProps & { children: ReactNode }) {
  const { t } = useMessages(sidebarMessages);
  return (
    <>
      {(icon === "" || present(icon)) && (
        <span className="culmen-sidebar__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="culmen-sidebar__label">{children}</span>
      {present(badge) && <span className="culmen-sidebar__badge">{badge}</span>}
      {unread && (
        <span className="culmen-sidebar__unread" role="img" aria-label={t("sidebar.unread")} />
      )}
    </>
  );
}

export function MenuLink({
  icon,
  badge,
  unread = false,
  tooltip,
  current = false,
  className,
  children,
  onClick,
  ref,
  ...rest
}: SidebarLinkProps) {
  const { attach, tip, name, narrow, setOpenNarrow } = useEntry(tooltip, children, ref);
  return (
    <>
      <a
        aria-label={name}
        {...rest}
        ref={attach}
        className={classes("culmen-sidebar__entry", className)}
        aria-current={current ? "page" : undefined}
        data-current={current ? "" : undefined}
        data-unread={unread ? "" : undefined}
        onClick={(event) => {
          onClick?.(event);
          if (narrow) setOpenNarrow(false);
        }}
      >
        <Inside icon={icon} badge={badge} unread={unread}>
          {children}
        </Inside>
      </a>
      {tip}
    </>
  );
}

export function MenuButton({
  icon,
  badge,
  unread = false,
  tooltip,
  className,
  children,
  onClick,
  ref,
  ...rest
}: SidebarButtonProps) {
  const { attach, tip, name, narrow, setOpenNarrow } = useEntry(tooltip, children, ref);
  const opensMore = rest["aria-expanded"] !== undefined || rest["aria-haspopup"] !== undefined;
  return (
    <>
      <button
        type="button"
        aria-label={name}
        {...rest}
        ref={attach}
        className={classes("culmen-sidebar__entry", className)}
        data-unread={unread ? "" : undefined}
        onClick={(event) => {
          onClick?.(event);
          if (narrow && !opensMore && !event.defaultPrevented) setOpenNarrow(false);
        }}
      >
        <Inside icon={icon} badge={badge} unread={unread}>
          {children}
        </Inside>
      </button>
      {tip}
    </>
  );
}

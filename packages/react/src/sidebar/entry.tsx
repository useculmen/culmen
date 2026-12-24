"use client";

import { sidebarMessages } from "@culmen/core";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import { use, type MouseEvent, type ReactElement, type ReactNode } from "react";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import { CollapsibleContext, useProvider } from "./sidebar-state.ts";
import type { SidebarButtonProps, SidebarEntryProps, SidebarLinkProps } from "./types.ts";

type Attributes = Record<string, unknown>;

interface HintedProps {
  tooltip: string | undefined;
  label: ReactNode;
  attributes: Attributes;
  render: (attributes: Attributes) => ReactElement;
}

function Hinted({ tooltip, label, attributes, render }: HintedProps) {
  const { open, narrow } = useProvider("An entry");
  const tip = tooltip ?? (typeof label === "string" ? label : undefined);
  if (use(CollapsibleContext) !== "icon" || narrow || tip === undefined) return render(attributes);
  return (
    <Tooltip type="label" disabled={open}>
      <TooltipTrigger
        {...attributes}
        render={(given) =>
          render(open ? { ...given, "aria-labelledby": attributes["aria-labelledby"] } : given)
        }
      />
      {!open && (
        <TooltipContent className="culmen-tooltip" side="right" sideOffset={8}>
          {tip}
        </TooltipContent>
      )}
    </Tooltip>
  );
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
  ...rest
}: SidebarLinkProps) {
  const { narrow, setOpenNarrow } = useProvider("Sidebar.MenuLink");
  return (
    <Hinted
      tooltip={tooltip}
      label={children}
      attributes={{
        ...rest,
        className: classes("culmen-sidebar__entry", className),
        "aria-current": current ? "page" : undefined,
        "data-current": current ? "" : undefined,
        "data-unread": unread ? "" : undefined,
        onClick: (event: MouseEvent<HTMLAnchorElement>) => {
          onClick?.(event);
          if (narrow) setOpenNarrow(false);
        },
      }}
      render={({ type: _type, ...attributes }) => (
        <a {...attributes}>
          <Inside icon={icon} badge={badge} unread={unread}>
            {children}
          </Inside>
        </a>
      )}
    />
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
  ...rest
}: SidebarButtonProps) {
  const { narrow, setOpenNarrow } = useProvider("Sidebar.MenuButton");
  const opensMore = rest["aria-expanded"] !== undefined || rest["aria-haspopup"] !== undefined;
  return (
    <Hinted
      tooltip={tooltip}
      label={children}
      attributes={{
        type: "button",
        ...rest,
        className: classes("culmen-sidebar__entry", className),
        "data-unread": unread ? "" : undefined,
        onClick: (event: MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          if (narrow && !opensMore && !event.defaultPrevented) setOpenNarrow(false);
        },
      }}
      render={(attributes) => (
        <button {...attributes}>
          <Inside icon={icon} badge={badge} unread={unread}>
            {children}
          </Inside>
        </button>
      )}
    />
  );
}

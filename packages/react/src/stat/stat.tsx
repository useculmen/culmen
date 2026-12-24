"use client";

import { trendingDownIcon, trendingUpIcon } from "@culmen/icons";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { present } from "../present.ts";
import type {
  StatChangeProps,
  StatLabelProps,
  StatPartProps,
  StatProps,
  StatRootProps,
} from "./types.ts";

const trendIcons = { up: trendingUpIcon, down: trendingDownIcon };

export function Root({ tone = "neutral", className, ...rest }: StatRootProps) {
  return <div {...rest} className={classes("culmen-stat", className)} data-tone={tone} />;
}

export function Label({ href, className, children, ...rest }: StatLabelProps) {
  return (
    <div {...rest} className={classes("culmen-stat__label", className)}>
      {href === undefined ? (
        children
      ) : (
        <a className="culmen-stat__link" href={href}>
          {children}
        </a>
      )}
    </div>
  );
}

export function Value({ className, ...rest }: StatPartProps) {
  return <div {...rest} className={classes("culmen-stat__value", className)} />;
}

export function Change({ trend, className, children, ...rest }: StatChangeProps) {
  return (
    <div {...rest} className={classes("culmen-stat__change", className)}>
      {trend && <Icon icon={trendIcons[trend]} className="culmen-stat__icon" decorative />}
      {children}
    </div>
  );
}

export function WholeStat({ label, value, change, trend, href, ...rest }: StatProps) {
  return (
    <Root {...rest}>
      <Label href={href}>{label}</Label>
      <Value>{value}</Value>
      {present(change) && <Change trend={trend}>{change}</Change>}
    </Root>
  );
}

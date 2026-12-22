"use client";

import { loadedIcon, loadIcons, type IconDrawing } from "@culmen/icons";
import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type AnimationEvent,
  type CSSProperties,
} from "react";
import { classes } from "../classes.ts";
import type { IconProps, IconProviderProps } from "./types.ts";

const Sprite = createContext<string | null>(null);

export function IconProvider({ sprite, children }: IconProviderProps) {
  return <Sprite value={sprite}>{children}</Sprite>;
}

const stay = () => {};
const wait = () => stay;
const load = (redraw: () => void) => {
  loadIcons().then(redraw, stay);
  return stay;
};

const camelCase = (name: string) =>
  name.startsWith("--")
    ? name
    : name.replaceAll(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

const styleFrom = (text: string | undefined): CSSProperties | undefined =>
  text === undefined
    ? undefined
    : Object.fromEntries(
        text.split(";").map((declaration) => {
          const colon = declaration.indexOf(":");
          return [camelCase(declaration.slice(0, colon)), declaration.slice(colon + 1)];
        }),
      );

const settle = (event: AnimationEvent) => event.currentTarget.removeAttribute("data-enter");

function Shape({ path, entering }: { path: IconDrawing["paths"][number]; entering: boolean }) {
  const [entry] = useState(entering ? (path.pathLength ? "draw" : "grow") : undefined);
  const { style, "fill-rule": fillRule, "stroke-width": strokeWidth, ...rest } = path;
  return (
    <path
      {...rest}
      fillRule={fillRule}
      strokeWidth={strokeWidth}
      style={styleFrom(style)}
      data-enter={entry}
      onAnimationEnd={settle}
    />
  );
}

function Drawing({ drawing, entering }: { drawing: IconDrawing; entering: boolean }) {
  return (
    <g style={styleFrom(drawing.style)}>
      {drawing.paths.map((path) => (
        <Shape key={path.d} path={path} entering={entering} />
      ))}
    </g>
  );
}

export function Icon({
  size = "md",
  twoTone = false,
  animated = false,
  icon,
  label,
  decorative,
  className,
  ...rest
}: IconProps) {
  const sprite = useContext(Sprite);
  const imported = typeof icon === "string" ? undefined : icon;
  const missing = sprite === null && typeof icon === "string";
  const named = useSyncExternalStore(
    missing ? load : wait,
    () => (missing ? loadedIcon(icon) : undefined),
    () => undefined,
  );
  const drawing = imported ?? named;
  const [shown, setShown] = useState({ icon, changed: false });
  if (shown.icon !== icon) setShown({ icon, changed: true });
  const entering = shown.changed;
  return (
    <svg
      {...rest}
      viewBox={drawing && "0 0 24 24"}
      className={classes("culmen-icon", className)}
      data-size={size}
      data-two-tone={twoTone ? "" : undefined}
      data-animated={animated ? "" : undefined}
      role={decorative ? undefined : "img"}
      aria-label={label}
      aria-hidden={decorative ? "true" : undefined}
    >
      {drawing && <Drawing drawing={drawing} entering={entering} />}
      {sprite !== null && typeof icon === "string" && (
        <use
          key={icon}
          href={`${sprite}#${icon}`}
          data-enter={entering ? "grow" : undefined}
          onAnimationEnd={settle}
        />
      )}
    </svg>
  );
}

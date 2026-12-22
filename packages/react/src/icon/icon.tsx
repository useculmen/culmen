"use client";

import type { IconDrawing } from "@culmen/icons";
import { createContext, useContext, type CSSProperties } from "react";
import { classes } from "../classes.ts";
import type { IconProps, IconProviderProps } from "./types.ts";

declare const process: { env: { NODE_ENV?: string } };

const Sprite = createContext<string | null>(null);

export function IconProvider({ sprite, children }: IconProviderProps) {
  return <Sprite value={sprite}>{children}</Sprite>;
}

let warnedMissingSprite = false;

const warnMissingSprite = () => {
  if (warnedMissingSprite || process.env.NODE_ENV === "production") return;
  warnedMissingSprite = true;
  console.warn(
    "Culmen Icon was given an icon by name without an IconProvider, so it draws nothing. Import the icon from @culmen/icons, or wrap the app in IconProvider with the URL of @culmen/icons/sprite.svg.",
  );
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

function Drawing({ drawing }: { drawing: IconDrawing }) {
  return (
    <g style={styleFrom(drawing.style)}>
      {drawing.paths.map(
        ({ style, "fill-rule": fillRule, "stroke-width": strokeWidth, ...path }) => (
          <path
            key={path.d}
            {...path}
            fillRule={fillRule}
            strokeWidth={strokeWidth}
            style={styleFrom(style)}
          />
        ),
      )}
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
  if (sprite === null && typeof icon === "string") warnMissingSprite();
  return (
    <svg
      {...rest}
      viewBox={typeof icon === "string" ? undefined : "0 0 24 24"}
      className={classes("culmen-icon", className)}
      data-size={size}
      data-two-tone={twoTone ? "" : undefined}
      data-animated={animated ? "" : undefined}
      role={decorative ? undefined : "img"}
      aria-label={label}
      aria-hidden={decorative ? "true" : undefined}
    >
      {typeof icon === "string" ? (
        <use href={`${sprite ?? ""}#${icon}`} />
      ) : (
        <Drawing drawing={icon} />
      )}
    </svg>
  );
}

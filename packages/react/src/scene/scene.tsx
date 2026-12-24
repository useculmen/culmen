"use client";

import { classes } from "../classes.ts";
import type { SceneProps } from "./types.ts";

export function Scene({ scene, className, ...rest }: SceneProps) {
  return (
    <svg
      {...rest}
      className={classes("culmen-scene", className)}
      viewBox="0 0 200 150"
      aria-hidden="true"
    >
      {scene.shapes.map(({ d, fill, stroke, width }, index) => (
        <path key={index} d={d} data-fill={fill} data-stroke={stroke} strokeWidth={width} />
      ))}
    </svg>
  );
}

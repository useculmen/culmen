"use client";

import { useMemo } from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { mergeRefs } from "../refs.ts";
import { useHint } from "./hint.tsx";
import type { IconButtonProps } from "./types.ts";

export function IconButton({
  variant = "ghost",
  size = "md",
  icon,
  tooltip,
  className,
  ref,
  ...rest
}: IconButtonProps) {
  const { anchor, tip } = useHint<HTMLButtonElement>(
    tooltip === false ? undefined : tooltip || rest["aria-label"],
  );
  const attach = useMemo(() => mergeRefs(anchor, ref), [anchor, ref]);
  return (
    <>
      <Button
        {...rest}
        ref={attach}
        variant={variant}
        size={size}
        className={classes("culmen-icon-button", className)}
      >
        <Icon icon={icon} size={size} decorative />
      </Button>
      {tip}
    </>
  );
}

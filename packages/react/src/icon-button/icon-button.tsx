"use client";

import { watchHint } from "@culmen/core/controls";
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { mergeRefs } from "../refs.ts";
import type { IconButtonProps, IconTooltipProps } from "./types.ts";

interface Hint {
  Tip: ComponentType<IconTooltipProps>;
  anchor: HTMLElement;
}

export function IconButton({
  variant = "ghost",
  size = "md",
  icon,
  tooltip,
  className,
  ref,
  ...rest
}: IconButtonProps) {
  const own = useRef<HTMLButtonElement>(null);
  const attach = useMemo(() => mergeRefs(own, ref), [ref]);
  const [hint, setHint] = useState<Hint>();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const anchor = own.current!;
    let loaded = false;
    let wanted = false;
    const unwatch = watchHint(anchor, (shown) => {
      wanted = shown;
      if (!shown || loaded) {
        setOpen(shown);
        return;
      }
      void import("./icon-tooltip.tsx").then(({ IconTooltip }) => {
        if (!wanted) return;
        loaded = true;
        flushSync(() => setHint({ Tip: IconTooltip, anchor }));
        setOpen(true);
      });
    });
    return () => {
      wanted = false;
      unwatch();
      setOpen(false);
    };
  }, []);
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
      {tooltip !== false && hint && (
        <hint.Tip
          anchor={hint.anchor}
          open={open}
          onClose={() => setOpen(false)}
          text={tooltip || rest["aria-label"]}
        />
      )}
    </>
  );
}

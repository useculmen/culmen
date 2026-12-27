"use client";

import { announceContents, loaderDelay, muteLiveRegion } from "@culmen/core";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { classes } from "../classes.ts";
import { mergeRefs } from "../refs.ts";
import type { SpinnerProps } from "./types.ts";

export function Spinner({ size = "md", label, className, ref, ...rest }: SpinnerProps) {
  const root = useRef<HTMLSpanElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  useLayoutEffect(() => muteLiveRegion(root.current!), []);
  useEffect(() => {
    const element = root.current!;
    let withdraw: (() => void) | undefined;
    const timer = setTimeout(() => {
      if (element.closest("[aria-hidden='true'], [inert]")) return;
      withdraw = announceContents(element, () => ({ priority: "whenever", topic: "spinner" }));
    }, loaderDelay);
    return () => {
      clearTimeout(timer);
      withdraw?.();
    };
  }, []);
  return (
    <span
      {...rest}
      ref={attach}
      className={classes("culmen-spinner", className)}
      role="status"
      data-size={size}
    >
      <span className="culmen-spinner__label">{label}</span>
    </span>
  );
}

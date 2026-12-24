"use client";

import { watchScrollBody } from "@culmen/core/controls";
import { useLayoutEffect, useMemo, useRef, type ComponentPropsWithRef } from "react";
import { classes } from "./classes.ts";
import { mergeRefs } from "./refs.ts";

export function ScrollBody({
  part,
  className,
  ref,
  ...rest
}: ComponentPropsWithRef<"div"> & { part: string }) {
  const body = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(body, ref), [ref]);
  useLayoutEffect(() => watchScrollBody(body.current!), []);
  return <div {...rest} ref={attach} className={classes(part, className)} />;
}

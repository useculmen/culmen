"use client";

import { drawMath, watchScrollStop, type MathLoader } from "@culmen/core";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { Loader } from "./loader.ts";

export function Formula({
  text,
  source,
  display,
  open,
  block,
  library,
  load,
}: Loader<MathLoader> & {
  text: string;
  source: string;
  display: boolean;
  open: boolean;
  block: boolean;
}) {
  const element = useRef<HTMLSpanElement>(null);
  const drawn = useMemo(
    () => (library && !open ? drawMath(library.default, text, display) : undefined),
    [library, open, text, display],
  );
  useEffect(load, [load]);
  useLayoutEffect(() => {
    if (!drawn) return;
    element.current!.replaceChildren(drawn);
    return watchScrollStop(element.current!);
  }, [drawn]);
  const code = <code data-language="math">{source}</code>;
  if (drawn === null) return block ? <pre tabIndex={0}>{code}</pre> : code;
  return (
    <span
      ref={element}
      className="culmen-markdown__formula"
      data-display={display ? "" : undefined}
    >
      {drawn ? null : source}
    </span>
  );
}

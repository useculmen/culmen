"use client";

import { filePage, frameAddress } from "@culmen/core";
import { useLayoutEffect, useMemo, useRef } from "react";

interface PageProps {
  name: string;
  text: string;
  domains: readonly string[] | undefined;
}

export function Page({ name, text, domains }: PageProps) {
  const page = useMemo(() => filePage(text, name, domains), [text, name, domains]);
  const frame = useRef<HTMLIFrameElement>(null);
  useLayoutEffect(() => {
    const url = frameAddress(page);
    frame.current!.src = url;
    return () => URL.revokeObjectURL(url);
  }, [page]);
  return (
    <iframe
      ref={frame}
      className="culmen-file-viewer__frame"
      title={name}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
    />
  );
}

"use client";

import { filePage, frameAddress } from "@culmen/core";
import { useLayoutEffect, useMemo, useRef } from "react";

interface PageProps {
  fileName: string;
  text: string;
  domains: readonly string[] | undefined;
}

export function Page({ fileName, text, domains }: PageProps) {
  const page = useMemo(() => filePage(text, fileName, domains), [text, fileName, domains]);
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
      title={fileName}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
    />
  );
}

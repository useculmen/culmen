"use client";

import {
  diagramName,
  diagramTheme,
  drawDiagram,
  markdownMessages,
  watchScrollStop,
  watchTheme,
  type DiagramLoader,
  type DiagramPicture,
} from "@culmen/core";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMessages } from "../locale/locale.tsx";
import type { Loader } from "./loader.ts";

const smallestScale = 0.8;

function Picture({
  picture: { url, width, height },
  name,
  onError,
}: {
  picture: DiagramPicture;
  name: string;
  onError: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => watchScrollStop(box.current!), []);
  return (
    <div ref={box} className="culmen-markdown__diagram">
      <img
        src={url}
        width={width}
        height={height}
        alt={name}
        style={{ minInlineSize: `${width * smallestScale}px` }}
        onError={onError}
      />
    </div>
  );
}

export function Diagram({
  text,
  open,
  library,
  load,
}: Loader<DiagramLoader> & { text: string; open: boolean }) {
  const { t } = useMessages(markdownMessages);
  const figure = useRef<HTMLElement>(null);
  const [theme, setTheme] = useState<string>();
  const [drawn, setDrawn] = useState<{ source: string; picture: DiagramPicture }>();
  const picture = !open && drawn?.source === text ? drawn.picture : undefined;
  useEffect(load, [load]);
  useEffect(() => {
    const readTheme = () => setTheme(diagramTheme(figure.current!));
    readTheme();
    return watchTheme(figure.current!, readTheme);
  }, []);
  useEffect(() => {
    if (!library || open || theme === undefined) return;
    let isCurrent = true;
    drawDiagram(library, text, theme).then(
      (next) => isCurrent && setDrawn({ source: text, picture: next }),
      () => isCurrent && setDrawn(undefined),
    );
    return () => {
      isCurrent = false;
    };
  }, [library, text, open, theme]);
  const code = (
    <pre tabIndex={0}>
      <code data-language="mermaid">{text}</code>
    </pre>
  );
  return (
    <figure ref={figure}>
      {picture ? (
        <>
          <Picture
            picture={picture}
            name={diagramName(text) ?? t("markdown.diagram")}
            onError={() => setDrawn(undefined)}
          />
          <details>
            <summary>{t("markdown.diagramSource")}</summary>
            {code}
          </details>
        </>
      ) : (
        code
      )}
    </figure>
  );
}

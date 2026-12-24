import { createEffect, createMemo, createSignal, onSettled, Show } from "solid-js";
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
import type { MarkdownBlock } from "@culmen/core/markdown";
import { useMessages } from "../locale/locale.tsx";
import type { Loader } from "./loader.ts";

type Node = Extract<MarkdownBlock, { type: "diagram" }>;

const smallestScale = 0.8;

function Picture(props: { picture: DiagramPicture; name: string; onError: () => void }) {
  let box!: HTMLDivElement;
  onSettled(() => watchScrollStop(box));
  return (
    <div ref={box} class="culmen-markdown__diagram">
      <img
        src={props.picture.url}
        width={props.picture.width}
        height={props.picture.height}
        alt={props.name}
        style={{ "min-inline-size": `${props.picture.width * smallestScale}px` }}
        onError={() => props.onError()}
      />
    </div>
  );
}

export function Diagram(props: { node: Node; diagram: Loader<DiagramLoader> }) {
  const { t } = useMessages(markdownMessages);
  let figure!: HTMLElement;
  const [theme, setTheme] = createSignal<string>();
  const [drawn, setDrawn] = createSignal<{ source: string; picture: DiagramPicture }>();
  const source = createMemo(() => (props.node.open ? undefined : props.node.text));
  const picture = () => (drawn()?.source === source() ? drawn()?.picture : undefined);
  onSettled(() => {
    props.diagram.load();
    const readTheme = () => setTheme(diagramTheme(figure));
    readTheme();
    return watchTheme(figure, readTheme);
  });
  createEffect(
    () => [props.diagram.loaded(), source(), theme()] as const,
    ([library, text, colors]) => {
      if (!library || text === undefined || colors === undefined) return;
      let isCurrent = true;
      drawDiagram(library, text, colors).then(
        (next) => isCurrent && setDrawn({ source: text, picture: next }),
        () => isCurrent && setDrawn(undefined),
      );
      return () => {
        isCurrent = false;
      };
    },
  );
  const code = () => (
    <pre tabindex="0">
      <code data-language="mermaid">{props.node.text}</code>
    </pre>
  );
  return (
    <figure ref={figure}>
      <Show when={picture()} fallback={code()}>
        {(shown) => (
          <>
            <Picture
              picture={shown()}
              name={diagramName(props.node.text) ?? t("markdown.diagram")}
              onError={() => setDrawn(undefined)}
            />
            <details>
              <summary>{t("markdown.diagramSource")}</summary>
              {code()}
            </details>
          </>
        )}
      </Show>
    </figure>
  );
}

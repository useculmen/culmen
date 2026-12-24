import { createMemo, createSignal, merge, omit, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import {
  toA2uiBoolean,
  toA2uiText,
  writeA2uiData,
  type A2uiMediaPolicy,
  type A2uiSurface as A2uiSurfaceModel,
  type A2uiValue,
} from "@culmen/core/adapters/a2ui";
import type { A2uiRendererMessage } from "@culmen/core/adapters/a2ui-messages";
import {
  generativeRoot,
  generativeText,
  parseGenerativeMarkdown,
} from "@culmen/core/adapters/generative-markdown";
import type spec from "@culmen/core/specs/generative-markdown";
import { culmenCatalog } from "../a2ui-catalog/a2ui-catalog.tsx";
import { Surface, type A2uiCatalog } from "../a2ui-surface/surface.tsx";
import { Markdown, type MarkdownProps } from "../markdown/markdown.tsx";

type GenerativeMarkdownSpecProps = SpecProps<typeof spec>;

export interface GenerativeMarkdownProps
  extends
    GenerativeMarkdownSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof GenerativeMarkdownSpecProps | "children"> {
  children: string;
  catalog?: A2uiCatalog;
  data?: A2uiValue;
  defaultData?: A2uiValue;
  onDataChange?: (data: A2uiValue, details: ChangeDetails, path: string) => void;
  onMessage?: (message: A2uiRendererMessage, details: ChangeDetails) => void;
  media?: A2uiMediaPolicy;
  mention?: MarkdownProps["mention"];
  citation?: MarkdownProps["citation"];
  math?: MarkdownProps["math"];
  diagram?: MarkdownProps["diagram"];
}

const catalogId = "generative-markdown";

export function GenerativeMarkdown(props: GenerativeMarkdownProps) {
  const merged = merge({ size: "md", streaming: false, catalog: culmenCatalog } as const, props);
  const rest = omit(
    merged,
    "children",
    "catalog",
    "data",
    "defaultData",
    "onDataChange",
    "mention",
    "citation",
    "math",
    "diagram",
    "size",
    "class",
  );
  const [entered, setEntered] = createSignal<A2uiValue>(untrack(() => props.defaultData) ?? {});
  const data = () => props.data ?? entered();
  const catalog = createMemo(() => merged.catalog);
  const catalogs = createMemo(() => ({
    [catalogId]: {
      functions: catalog().functions,
      slots: { ...catalog().slots, [generativeRoot]: ["children"] },
      components: {
        ...catalog().components,
        [generativeRoot]: (root) => <>{root.slot("children")}</>,
        [generativeText]: (text) => (
          <Markdown
            size={merged.size}
            streaming={toA2uiBoolean(text.node.props["streaming"])}
            mention={merged.mention}
            citation={merged.citation}
            math={merged.math}
            diagram={merged.diagram}
          >
            {toA2uiText(text.node.props["text"])}
          </Markdown>
        ),
      },
    } satisfies A2uiCatalog,
  }));
  const names = createMemo(() => new Set(Object.keys(catalog().components)));
  const parsed = createMemo(() =>
    parseGenerativeMarkdown(merged.children, {
      names: names(),
      slots: catalog().slots,
      streaming: merged.streaming,
    }),
  );
  const surface = (): A2uiSurfaceModel => ({
    id: catalogId,
    catalogId,
    sendDataModel: false,
    data: data(),
    components: parsed().components,
  });
  return (
    <Surface
      {...rest}
      class={["culmen-generative-markdown", merged.class]}
      data-size={merged.size}
      surface={surface()}
      catalogs={catalogs()}
      onDataChange={(path, value, details) => {
        const next = writeA2uiData(data(), path, value);
        props.onDataChange?.(next, details, path);
        if (!details.canceled) setEntered(next);
      }}
    />
  );
}

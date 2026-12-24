import type { ChangeDetails, SpecProps } from "@culmen/core";
import type { A2uiMediaPolicy, A2uiValue } from "@culmen/core/adapters/a2ui";
import type { A2uiRendererMessage } from "@culmen/core/adapters/a2ui-messages";
import type spec from "@culmen/core/specs/generative-markdown";
import type { ComponentPropsWithRef } from "react";
import type { A2uiCatalog } from "../a2ui-surface/types.ts";
import type { MarkdownProps } from "../markdown/types.ts";

type GenerativeMarkdownSpecProps = SpecProps<typeof spec>;

export interface GenerativeMarkdownProps
  extends
    GenerativeMarkdownSpecProps,
    Omit<ComponentPropsWithRef<"div">, keyof GenerativeMarkdownSpecProps | "children"> {
  children: string;
  catalog?: A2uiCatalog | undefined;
  data?: A2uiValue | undefined;
  defaultData?: A2uiValue | undefined;
  onDataChange?: ((data: A2uiValue, details: ChangeDetails, path: string) => void) | undefined;
  onMessage?: ((message: A2uiRendererMessage, details: ChangeDetails) => void) | undefined;
  media?: A2uiMediaPolicy | undefined;
  mention?: MarkdownProps["mention"];
  citation?: MarkdownProps["citation"];
  math?: MarkdownProps["math"];
  diagram?: MarkdownProps["diagram"];
}

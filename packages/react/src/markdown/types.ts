import type { CodeHighlighter, DiagramLoader, MathLoader, SpecProps } from "@culmen/core";
import type { MarkdownCitation, MarkdownCode, MarkdownMention } from "@culmen/core/markdown";
import type spec from "@culmen/core/specs/markdown";
import type { ComponentPropsWithRef, ReactNode } from "react";

type MarkdownSpecProps = SpecProps<typeof spec>;

export interface MarkdownProps
  extends MarkdownSpecProps, Omit<ComponentPropsWithRef<"div">, keyof MarkdownSpecProps> {
  children: string;
  highlight?: CodeHighlighter | null | undefined;
  mention?: ((mention: MarkdownMention) => ReactNode) | undefined;
  citation?: ((citation: MarkdownCitation) => ReactNode) | undefined;
  code?: ((code: MarkdownCode) => ReactNode) | undefined;
  math?: MathLoader | null | undefined;
  diagram?: DiagramLoader | null | undefined;
  headingIds?: string | undefined;
}

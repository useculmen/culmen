import type { ChangeDetails, CodeHighlighter, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/code-block";
import type { ComponentPropsWithRef } from "react";

type CodeBlockSpecProps = SpecProps<typeof spec>;

export interface LinesProps {
  lineNumbers?: boolean | undefined;
  startLine?: number | undefined;
  markedLines?: readonly number[] | undefined;
  foldAfter?: number | undefined;
  expanded?: boolean | undefined;
  defaultExpanded?: boolean | undefined;
  onExpandedChange?: ((expanded: boolean, details: ChangeDetails) => void) | undefined;
}

export interface CodeBlockProps
  extends
    CodeBlockSpecProps,
    Omit<LinesProps, keyof CodeBlockSpecProps>,
    Omit<
      ComponentPropsWithRef<"figure">,
      keyof CodeBlockSpecProps | keyof LinesProps | "children"
    > {
  code: string;
  language?: string | undefined;
  fileName?: string | undefined;
  copyLabel?: string | undefined;
  copiedLabel?: string | undefined;
  highlight?: CodeHighlighter | null | undefined;
}

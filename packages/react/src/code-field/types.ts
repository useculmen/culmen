import type { ChangeDetails, CodeHighlighter, SpecProps } from "@culmen/core";
import type { CodeCompletions, CodeCompletionSource, CodeProblem } from "@culmen/core/engines/code";
import type spec from "@culmen/core/specs/code-field";
import type { ComponentPropsWithRef } from "react";
import type { FieldText } from "../field/types.ts";

type CodeFieldSpecProps = SpecProps<typeof spec>;

export type CodeFieldSize = NonNullable<CodeFieldSpecProps["size"]>;

export interface CodeFieldProps
  extends
    CodeFieldSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"textarea">,
      keyof CodeFieldSpecProps | "value" | "defaultValue" | "children" | "rows" | "cols"
    > {
  value?: string;
  defaultValue?: string;
  language?: string;
  highlight?: CodeHighlighter | null;
  completions?: CodeCompletions;
  complete?: CodeCompletionSource;
  problems?: readonly CodeProblem[];
  tabIndents?: boolean;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

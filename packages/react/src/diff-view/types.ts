import type { ChangeDetails, CodeHighlighter, SpecProps } from "@culmen/core";
import type { StagedChange } from "@culmen/core/engines/operate";
import type spec from "@culmen/core/specs/diff-view";
import type { ComponentPropsWithRef } from "react";

type DiffViewSpecProps = SpecProps<typeof spec>;

export type DiffLayout = NonNullable<DiffViewSpecProps["layout"]>;

type AnswerHandler = (ids: readonly string[], details: ChangeDetails) => void;

export interface DiffViewProps
  extends
    DiffViewSpecProps,
    Omit<ComponentPropsWithRef<"figure">, keyof DiffViewSpecProps | "children"> {
  patch: string;
  fileName?: string | undefined;
  language?: string | undefined;
  highlight?: CodeHighlighter | null | undefined;
  oldText?: string | undefined;
  newText?: string | undefined;
  changes?: readonly StagedChange[] | undefined;
  onKeep?: AnswerHandler | undefined;
  onUndo?: AnswerHandler | undefined;
  openFolds?: readonly number[] | undefined;
  defaultOpenFolds?: readonly number[] | undefined;
  onOpenFoldsChange?: ((openFolds: readonly number[], details: ChangeDetails) => void) | undefined;
}

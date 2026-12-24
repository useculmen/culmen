import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/terminal-output";
import type { ComponentPropsWithRef } from "react";
import type { LinesProps } from "../code-block/types.ts";

type TerminalOutputSpecProps = SpecProps<typeof spec>;

export interface TerminalOutputProps
  extends
    TerminalOutputSpecProps,
    Omit<LinesProps, keyof TerminalOutputSpecProps>,
    Omit<
      ComponentPropsWithRef<"figure">,
      keyof TerminalOutputSpecProps | keyof LinesProps | "children"
    > {
  output: string;
  command?: string | undefined;
  statusLabel?: string | undefined;
  jumpLabel?: string | undefined;
}

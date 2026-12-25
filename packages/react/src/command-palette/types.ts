import type { ChangeDetails, CommandPaletteData, ToolCall } from "@culmen/core";
import type { AgentTool, ToolResult } from "@culmen/core/engines/bridge";
import type { ComponentPropsWithRef, ReactNode } from "react";

export type {
  CommandPaletteData,
  CommandPaletteGroup,
  CommandPaletteItem,
  CommandPaletteSeparator,
} from "@culmen/core";

export interface CommandPaletteModel {
  tools: () => readonly AgentTool[];
  choose: (
    words: string,
    context: { tools: readonly AgentTool[]; signal: AbortSignal },
  ) => Promise<readonly ToolCall[]>;
  onResults?: ((results: readonly ToolResult[]) => void) | undefined;
}

export interface CommandPaletteProps extends Omit<
  ComponentPropsWithRef<"div">,
  "children" | "aria-label"
> {
  className?: string | undefined;
  items: CommandPaletteData;
  search?:
    | ((query: string, context: { signal: AbortSignal }) => Promise<CommandPaletteData>)
    | undefined;
  model?: CommandPaletteModel | undefined;
  onAction?: ((value: string) => void) | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: ChangeDetails) => void) | undefined;
  query?: string | undefined;
  defaultQuery?: string | undefined;
  onQueryChange?: ((query: string, details: ChangeDetails) => void) | undefined;
  pages?: string[] | undefined;
  defaultPages?: string[] | undefined;
  onPagesChange?: ((pages: string[], details: ChangeDetails) => void) | undefined;
  shortcut?: string | undefined;
  inline?: boolean | undefined;
  label?: string | undefined;
  placeholder?: string | undefined;
  empty?: ReactNode;
  finalFocus?: (() => HTMLElement | null | undefined) | undefined;
}

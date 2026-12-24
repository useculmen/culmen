import type { ChangeDetails } from "@culmen/core";
import type {
  McpAppContext,
  McpAppFields,
  McpAppModelContext,
  McpAppPolicy,
  McpAppToolCall,
} from "@culmen/core/adapters/mcp-app";
import type { ComponentPropsWithRef } from "react";

export type AppRequest<T, R = void> = (value: T, details: ChangeDetails) => R | Promise<R>;

export interface McpAppFrameProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  html: string;
  label: string;
  host: { name: string; version: string };
  policy?: McpAppPolicy | undefined;
  sandbox?: string | undefined;
  context?: McpAppContext | undefined;
  input?: McpAppFields | undefined;
  streaming?: boolean | undefined;
  result?: McpAppFields | undefined;
  cancelled?: string | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: ChangeDetails) => void) | undefined;
  onToolCall?: AppRequest<McpAppToolCall, McpAppFields> | undefined;
  onResourceRead?: AppRequest<string, McpAppFields> | undefined;
  onLinkOpen?: AppRequest<string> | undefined;
  onMessageSend?: AppRequest<readonly McpAppFields[]> | undefined;
  onModelContextChange?: AppRequest<McpAppModelContext> | undefined;
}

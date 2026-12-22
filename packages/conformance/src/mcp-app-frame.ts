import type { ChangeDetails } from "@culmen/core";
import type {
  McpAppContext,
  McpAppFields,
  McpAppModelContext,
  McpAppPolicy,
  McpAppToolCall,
} from "@culmen/core/adapters/mcp-app";
import spec from "@culmen/core/specs/mcp-app-frame";
import { expect, test } from "vitest";
import { mcpAppFixture } from "./mcp-app-fixtures.ts";
import { renderMarkup } from "./markup.ts";
import { describeStatic } from "./static.ts";

type Request<T, R = void> = (value: T, details: ChangeDetails) => R | Promise<R>;

export interface McpAppFrameContract {
  html: string;
  label: string;
  host: { name: string; version: string };
  class?: string;
  policy?: McpAppPolicy;
  sandbox?: string;
  context?: McpAppContext;
  input?: McpAppFields;
  streaming?: boolean;
  result?: McpAppFields;
  cancelled?: string;
  open?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  onToolCall?: Request<McpAppToolCall, McpAppFields>;
  onResourceRead?: Request<string, McpAppFields>;
  onLinkOpen?: Request<string>;
  onMessageSend?: Request<readonly McpAppFields[]>;
  onModelContextChange?: Request<McpAppModelContext>;
}

export type Render = (props: McpAppFrameContract, container: HTMLElement) => () => void;

const frameOf = (root: ParentNode) => root.querySelector("iframe")!;

export const renderMcpAppMarkup = (
  props: { label: string; class?: string },
  container: HTMLElement,
) => {
  const dispose = renderMarkup(spec)(props.class ? { class: props.class } : {}, container);
  frameOf(container).title = props.label;
  return dispose;
};

export function describeMcpAppFrame(render: Render) {
  const { host, html, label } = mcpAppFixture;
  const mount = describeStatic<typeof spec, McpAppFrameContract>(
    spec,
    render,
    { host, html, label },
    (props, container) => {
      const page = document.querySelector<HTMLIFrameElement>("main iframe")?.srcdoc;
      const dispose = renderMcpAppMarkup(props, container);
      if (page) frameOf(container).srcdoc = page;
      return dispose;
    },
  );

  test("gives the frame a name and only the right to run scripts", () => {
    const frame = frameOf(mount());
    expect(frame.title).toBe("Forecast");
    expect([...frame.sandbox]).toEqual(["allow-scripts"]);
  });
}

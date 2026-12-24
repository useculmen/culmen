import { createChange, frameAddress } from "@culmen/core";
import {
  createMcpAppHost,
  mcpAppSandbox,
  mcpAppStyle,
  type McpAppContext,
  type McpAppHost,
} from "@culmen/core/adapters/mcp-app";
import type { AppRequest, McpAppFrameProps } from "./types.ts";

export type AppStatus = "loading" | "ready" | "failed";

export interface LoaderEvents {
  onStatus: (status: AppStatus) => void;
  onHeight: (height: number | undefined) => void;
  onClose: () => void;
}

const loadTime = 15_000;

export const sandboxUrl = (address: string) => {
  const url = new URL(address, location.href);
  return /^https?:$/.test(url.protocol) && url.origin !== location.origin ? url : undefined;
};

const ask = <T, R>(handler: () => AppRequest<T, R> | undefined) =>
  handler() &&
  (async (value: T) => {
    const details = createChange("app-request");
    const result = await handler()?.(value, details);
    if (details.canceled) throw new Error("The host refused this.");
    return result;
  });

export function createAppLoader({ onStatus, onHeight, onClose }: LoaderEvents) {
  let props!: McpAppFrameProps;
  let root!: HTMLElement;
  let shared: McpAppFrameProps["context"];
  let locale: string | undefined;
  let app: McpAppHost | undefined;

  const context = (): McpAppContext => ({
    displayMode: "inline",
    availableDisplayModes: ["inline"],
    platform: "web",
    locale: locale ?? document.documentElement.lang,
    ...mcpAppStyle(root),
    ...props.context,
  });
  const tool = () => ({
    input: props.input,
    streaming: props.streaming,
    result: props.result,
    cancelled: props.cancelled,
  });
  return {
    follow: (next: McpAppFrameProps, element: HTMLElement, spoken: string | undefined) => {
      const isNewContext = next.context !== shared || spoken !== locale;
      props = next;
      shared = next.context;
      root = element;
      locale = spoken;
      app?.setTool(tool());
      if (isNewContext) app?.setContext(context());
    },
    restyle: () => app?.setContext(context()),
    finish: () => app?.teardown("closed") ?? Promise.resolve(),
    load: (frame: HTMLIFrameElement, onUsed: () => void) => {
      if (frame.hasAttribute("src")) {
        onUsed();
        return undefined;
      }
      const url = props.sandbox === undefined ? undefined : sandboxUrl(props.sandbox);
      if (props.sandbox !== undefined && !url) return undefined;
      const current = createMcpAppHost({
        html: props.html,
        policy: props.policy,
        title: props.label,
        host: props.host,
        context: context(),
        tool: tool(),
        post: (message) => frame.contentWindow?.postMessage(message, url?.origin ?? "*"),
        onReady: () => {
          clearTimeout(timer);
          onStatus("ready");
        },
        onResize: onHeight,
        onCloseRequest: () => {
          const details = createChange("app-request");
          props.onOpenChange?.(false, details);
          if (!details.canceled) onClose();
        },
        callTool: ask(() => props.onToolCall),
        readResource: ask(() => props.onResourceRead),
        openLink: ask(() => props.onLinkOpen),
        sendMessage: ask(() => props.onMessageSend),
        updateModelContext: ask(() => props.onModelContextChange),
      });
      const receive = ({ data, source, origin }: MessageEvent) => {
        if (source === frame.contentWindow && origin === (url?.origin ?? "null"))
          current.receive(data);
      };
      const timer = setTimeout(() => onStatus("failed"), loadTime);
      addEventListener("message", receive);
      const address = url?.href ?? frameAddress(mcpAppSandbox([location.origin]));
      frame.src = address;
      app = current;
      return () => {
        clearTimeout(timer);
        if (!url) URL.revokeObjectURL(address);
        removeEventListener("message", receive);
        if (app === current) app = undefined;
        onStatus("loading");
        onHeight(undefined);
      };
    },
  };
}

export type AppLoader = ReturnType<typeof createAppLoader>;

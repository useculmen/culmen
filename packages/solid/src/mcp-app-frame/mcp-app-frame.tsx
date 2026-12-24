import { createEffect, createMemo, createSignal, omit, onSettled, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import { createChange, frameAddress, mcpAppFrameMessages, type ChangeDetails } from "@culmen/core";
import {
  createMcpAppHost,
  mcpAppPolicy,
  mcpAppSandbox,
  mcpAppStyle,
  type McpAppContext,
  type McpAppFields,
  type McpAppHost,
  type McpAppModelContext,
  type McpAppPolicy,
  type McpAppToolCall,
} from "@culmen/core/adapters/mcp-app";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

type AppRequest<T, R = void> = (value: T, details: ChangeDetails) => R | Promise<R>;

export interface McpAppFrameProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  html: string;
  label: string;
  host: { name: string; version: string };
  policy?: McpAppPolicy;
  sandbox?: string;
  context?: McpAppContext;
  input?: McpAppFields;
  streaming?: boolean;
  result?: McpAppFields;
  cancelled?: string;
  open?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  onToolCall?: AppRequest<McpAppToolCall, McpAppFields>;
  onResourceRead?: AppRequest<string, McpAppFields>;
  onLinkOpen?: AppRequest<string>;
  onMessageSend?: AppRequest<readonly McpAppFields[]>;
  onModelContextChange?: AppRequest<McpAppModelContext>;
}

const loadTime = 15_000;

const visit = (key: string) => (key ? {} : undefined);

const sandboxUrl = (address: string) => {
  const url = new URL(address, location.href);
  return /^https?:$/.test(url.protocol) && url.origin !== location.origin ? url : undefined;
};

const ask = <T, R>(handler: () => AppRequest<T, R> | undefined) =>
  untrack(handler) &&
  (async (value: T) => {
    const details = createChange("app-request");
    const result = await untrack(handler)?.(value, details);
    if (details.canceled) throw new Error("The host refused this.");
    return result;
  });

export function McpAppFrame(props: McpAppFrameProps) {
  const { t, locale } = useMessages(mcpAppFrameMessages);
  const rest = omit(
    props,
    "html",
    "label",
    "host",
    "policy",
    "sandbox",
    "context",
    "input",
    "streaming",
    "result",
    "cancelled",
    "open",
    "onOpenChange",
    "onToolCall",
    "onResourceRead",
    "onLinkOpen",
    "onMessageSend",
    "onModelContextChange",
    "class",
  );
  const [shown, setShown] = createSignal(true);
  const [state, setState] = createSignal<"loading" | "ready" | "failed">("loading");
  const speaker = createSpeaker(() => ({
    level: untrack(state) === "failed" ? "brief" : "full",
  }));
  const [height, setHeight] = createSignal<number>();
  const [themeChanges, setThemeChanges] = createSignal(0);
  const wanted = createMemo(() =>
    (props.open ?? shown())
      ? JSON.stringify([props.html, props.sandbox, mcpAppPolicy(props.policy)])
      : "",
  );
  const [loaded, setLoaded] = createSignal(visit(untrack(wanted)));
  let root!: HTMLDivElement;
  let app: McpAppHost | undefined;

  const context = (): McpAppContext => ({
    displayMode: "inline",
    availableDisplayModes: ["inline"],
    platform: "web",
    locale: locale() ?? document.documentElement.lang,
    ...mcpAppStyle(root),
    ...props.context,
  });
  const tool = () => ({
    input: props.input,
    streaming: props.streaming,
    result: props.result,
    cancelled: props.cancelled,
  });

  const load = (frame: HTMLIFrameElement) => {
    setState("loading");
    setHeight(undefined);
    const url = props.sandbox === undefined ? undefined : sandboxUrl(props.sandbox);
    if (props.sandbox !== undefined && !url) {
      setState("failed");
      return undefined;
    }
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
        setState("ready");
      },
      onResize: setHeight,
      onCloseRequest: () => {
        const details = createChange("app-request");
        props.onOpenChange?.(false, details);
        if (!details.canceled) setShown(false);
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
    const timer = setTimeout(() => setState("failed"), loadTime);
    addEventListener("message", receive);
    const address = url?.href ?? frameAddress(mcpAppSandbox([location.origin]));
    frame.src = address;
    app = current;
    return () => {
      clearTimeout(timer);
      if (!url) URL.revokeObjectURL(address);
      removeEventListener("message", receive);
      if (app === current) app = undefined;
    };
  };

  let latest = untrack(wanted);
  let leaving = false;
  createEffect(wanted, (next) => {
    if (next === latest) return;
    latest = next;
    if (leaving) return;
    leaving = true;
    void (app?.teardown("closed") ?? Promise.resolve()).then(() => {
      leaving = false;
      setLoaded(visit(latest));
    });
  });
  createEffect(tool, (next) => app?.setTool(next));
  createEffect(
    () => [props.context, locale(), themeChanges()],
    () => app?.setContext(untrack(context)),
  );
  const changed = () => setThemeChanges((count) => count + 1);
  onSettled(() => {
    const dark = matchMedia("(prefers-color-scheme: dark)");
    const observer = new MutationObserver(changed);
    const themed = [document.documentElement, document.body, root.closest(".culmen")];
    for (const element of themed)
      if (element) observer.observe(element, { attributeFilter: ["class", "data-mode", "style"] });
    dark.addEventListener("change", changed);
    return () => {
      dark.removeEventListener("change", changed);
      observer.disconnect();
    };
  });

  const Frame = () => {
    let frame!: HTMLIFrameElement;
    onSettled(() => untrack(() => load(frame)));
    return (
      <iframe
        ref={frame}
        class="culmen-mcp-app-frame__app"
        title={props.label}
        sandbox={props.sandbox === undefined ? "allow-scripts" : "allow-scripts allow-same-origin"}
        referrerpolicy="no-referrer"
        style={
          height() === undefined ? undefined : { "--culmen-mcp-app-frame-height": `${height()}px` }
        }
      />
    );
  };

  return (
    <div
      {...rest}
      ref={root}
      class={["culmen-mcp-app-frame", props.class]}
      data-state={loaded() ? state() : "closed"}
    >
      <Show when={loaded()} keyed>
        <Frame />
      </Show>
      <p class="culmen-mcp-app-frame__status" role="status" ref={speaker}>
        {!loaded() || state() === "ready"
          ? ""
          : t(state() === "failed" ? "mcpAppFrame.failed" : "mcpAppFrame.loading")}
      </p>
    </div>
  );
}

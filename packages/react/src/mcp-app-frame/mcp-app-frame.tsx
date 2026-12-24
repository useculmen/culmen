"use client";

import { mcpAppFrameMessages } from "@culmen/core";
import { mcpAppPolicy } from "@culmen/core/adapters/mcp-app";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
} from "react";
import { classes } from "../classes.ts";
import { useHydrated } from "../hydrated.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useSpeaker } from "../speak.ts";
import { useKept } from "../use-kept.ts";
import { createAppLoader, sandboxUrl, type AppLoader, type AppStatus } from "./app-loader.ts";
import type { McpAppFrameProps } from "./types.ts";

function Frame({
  loader,
  isOwnPage,
  ...rest
}: ComponentProps<"iframe"> & {
  loader: AppLoader;
  isOwnPage: boolean;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [visit, setVisit] = useState(0);
  useEffect(() => loader.load(frame.current!, () => setVisit(visit + 1)), [loader, visit]);
  return (
    <iframe
      {...rest}
      key={visit}
      ref={frame}
      className="culmen-mcp-app-frame__app"
      sandbox={isOwnPage ? "allow-scripts" : "allow-scripts allow-same-origin"}
      referrerPolicy="no-referrer"
    />
  );
}

export function McpAppFrame(props: McpAppFrameProps) {
  const {
    html,
    label,
    host: _host,
    policy,
    sandbox,
    context: givenContext,
    input: _input,
    streaming: _streaming,
    result: _result,
    cancelled: _cancelled,
    open,
    onOpenChange: _onOpenChange,
    onToolCall: _onToolCall,
    onResourceRead: _onResourceRead,
    onLinkOpen: _onLinkOpen,
    onMessageSend: _onMessageSend,
    onModelContextChange: _onModelContextChange,
    className,
    ref,
    ...rest
  } = props;
  const { t, locale } = useMessages(mcpAppFrameMessages);
  const context = useKept(givenContext);
  const [shown, setShown] = useState(true);
  const [status, setStatus] = useState<AppStatus>("loading");
  const [height, setHeight] = useState<number>();
  const [loader] = useState(() =>
    createAppLoader({
      onStatus: setStatus,
      onHeight: setHeight,
      onClose: () => setShown(false),
    }),
  );
  const isOpen = open ?? shown;
  const allowed = JSON.stringify(mcpAppPolicy(policy));
  const wanted = useMemo(
    () => (isOpen ? JSON.stringify([html, sandbox, allowed]) : ""),
    [isOpen, html, sandbox, allowed],
  );
  const [loaded, setLoaded] = useState({ visit: 0, isOpen });
  const latest = useRef(wanted);
  const leaving = useRef(false);
  const isRefused = useHydrated() && sandbox !== undefined && !sandboxUrl(sandbox);
  const state = isRefused ? "failed" : status;

  const speaker = useSpeaker<HTMLParagraphElement>(() => ({
    level: state === "failed" ? "brief" : "full",
  }));
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);

  useLayoutEffect(() => loader.follow({ ...props, context }, root.current!, locale));
  useEffect(() => {
    if (wanted === latest.current) return;
    latest.current = wanted;
    if (leaving.current) return;
    leaving.current = true;
    void loader.finish().then(() => {
      leaving.current = false;
      setLoaded(({ visit }) => ({ visit: visit + 1, isOpen: latest.current !== "" }));
    });
  }, [loader, wanted]);
  useEffect(() => {
    const dark = matchMedia("(prefers-color-scheme: dark)");
    const observer = new MutationObserver(loader.restyle);
    const themed = [document.documentElement, document.body, root.current!.closest(".culmen")];
    for (const element of themed)
      if (element) observer.observe(element, { attributeFilter: ["class", "data-mode", "style"] });
    dark.addEventListener("change", loader.restyle);
    return () => {
      dark.removeEventListener("change", loader.restyle);
      observer.disconnect();
    };
  }, [loader]);

  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-mcp-app-frame", className)}
      data-state={loaded.isOpen ? state : "closed"}
    >
      {loaded.isOpen && (
        <Frame
          key={loaded.visit}
          loader={loader}
          title={label}
          isOwnPage={sandbox === undefined}
          style={
            height === undefined
              ? undefined
              : ({ "--culmen-mcp-app-frame-height": `${height}px` } as CSSProperties)
          }
        />
      )}
      <p className="culmen-mcp-app-frame__status" role="status" ref={speaker}>
        {!loaded.isOpen || state === "ready"
          ? ""
          : t(state === "failed" ? "mcpAppFrame.failed" : "mcpAppFrame.loading")}
      </p>
    </div>
  );
}

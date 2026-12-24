"use client";

import {
  announce,
  canControl,
  liveViewMessages,
  screenNews,
  screenNodes,
  screenText,
  type ScreenInput,
  type ScreenNode,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { navigationIcon, takeoverIcon } from "@culmen/icons";
import {
  memo,
  useCallback,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type RefObject,
} from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useFocusReturn } from "../focus-return.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { mergeRefs } from "../refs.ts";
import { useSpeaker } from "../speak.ts";
import { ScreenTree } from "./screen-tree.tsx";
import type { LiveViewProps } from "./types.ts";

type Action = "takeOver" | "giveBack" | "retry";

interface BarProps {
  title: string;
  titleId: string;
  address: string | undefined;
  action: Action | undefined;
  button: RefObject<HTMLButtonElement | null>;
  onPress: (event: MouseEvent) => void;
}

const Bar = memo(function Bar({ title, titleId, address, action, button, onPress }: BarProps) {
  const { t } = useMessages(liveViewMessages);
  return (
    <div className="culmen-live-view__bar">
      <p className="culmen-live-view__title" id={titleId}>
        {title}
      </p>
      {address && <p className="culmen-live-view__address">{address}</p>}
      {action && (
        <Button
          ref={button}
          className="culmen-live-view__control"
          variant={action === "giveBack" ? "solid" : "outline"}
          size="sm"
          {...(action === "retry" ? {} : { startIcon: takeoverIcon })}
          onClick={onPress}
          onKeyDown={ignoreHeldEnter}
        >
          {t(`liveView.${action}`)}
        </Button>
      )}
    </div>
  );
});

const Pointer = memo(function Pointer({ x, y }: { x: number; y: number }) {
  return (
    <div
      className="culmen-live-view__pointer"
      aria-hidden="true"
      style={{ "--culmen-live-view-x": `${x}`, "--culmen-live-view-y": `${y}` } as CSSProperties}
    >
      <Icon className="culmen-live-view__cursor" icon={navigationIcon} size="sm" decorative />
    </div>
  );
});

const Tree = memo(ScreenTree);

export function LiveView({
  title,
  address,
  agent,
  activity,
  status = "running",
  control: givenControl,
  defaultControl = "agent",
  onControlChange,
  onRetry,
  pointer,
  tree,
  focused,
  onScreenInput,
  children,
  className,
  onFocus,
  onBlur,
  ref,
  ...rest
}: LiveViewProps) {
  const { t } = useMessages(liveViewMessages);
  const titleId = useId();
  const [ownControl, setOwnControl] = useState(defaultControl);
  const isOpen = canControl(status);
  if (!isOpen && ownControl !== "agent") setOwnControl("agent");
  const isHeld = isOpen && (givenControl ?? ownControl) === "person";
  const canRetry = status === "failed" && onRetry !== undefined;
  const root = useRef<HTMLElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const button = useRef<HTMLButtonElement>(null);
  const text = useSpeaker<HTMLParagraphElement>(() => ({
    priority: isHeld || status !== "running" ? "next" : "whenever",
  }));
  const control = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    control.current = button.current ?? text.current;
  });
  const focus = useFocusReturn(root, `${status} ${isHeld}`, control);

  const press = (event: MouseEvent) => {
    if (event.detail > 1) return;
    if (canRetry) return onRetry();
    const next = isHeld ? "agent" : "person";
    const reason = next === "person" ? "take-over-press" : "give-back-press";
    const details = changeFrom(reason, event.nativeEvent);
    onControlChange?.(next, details);
    if (!details.canceled) setOwnControl(next);
  };
  const latest = useRef({ press, onScreenInput });
  useLayoutEffect(() => {
    latest.current = { press, onScreenInput };
  });
  const onPress = useCallback((event: MouseEvent) => latest.current.press(event), []);
  const onInput = useCallback((input: ScreenInput) => latest.current.onScreenInput?.(input), []);
  const onRelease = useCallback(() => (button.current ?? text.current)?.focus(), [text]);

  const takesFocus = useEffectEvent(
    (node: ScreenNode) =>
      isHeld &&
      !!document.activeElement?.closest(".culmen-live-view__tree") &&
      root.current!.contains(document.activeElement) &&
      screenNodes([node]).some(({ id }) => id === focused),
  );
  const seen = useRef(tree);
  useLayoutEffect(() => {
    if (seen.current && tree)
      for (const node of screenNews(seen.current, tree).filter((news) => !takesFocus(news)))
        announce(screenText(node), {
          topic: `${titleId}-${node.id}`,
          level: node.role === "status" ? "full" : "brief",
          from: root.current!,
        });
    seen.current = tree;
  }, [tree, titleId]);

  const statusText = () => {
    const name = agent ?? t("liveView.agent");
    if (isHeld) return t("liveView.held", { agent: name });
    if (status === "running" && activity) return activity;
    return t(`liveView.${status}`, { agent: name });
  };

  return (
    <section
      {...rest}
      ref={attach}
      className={classes("culmen-live-view", className)}
      aria-labelledby={titleId}
      data-status={status}
      data-control={isHeld ? "person" : "agent"}
      onFocus={(event) => {
        focus.enter(event);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        focus.leave();
        onBlur?.(event);
      }}
    >
      <Bar
        title={title}
        titleId={titleId}
        address={address}
        action={canRetry ? "retry" : isHeld ? "giveBack" : isOpen ? "takeOver" : undefined}
        button={button}
        onPress={onPress}
      />
      <div className="culmen-live-view__screen">
        <div
          className="culmen-live-view__content"
          inert={!isHeld}
          aria-hidden={tree ? "true" : undefined}
        >
          {children}
        </div>
        {tree && (
          <Tree
            tree={tree}
            focused={focused}
            held={isHeld}
            onInput={onInput}
            onRelease={onRelease}
          />
        )}
        {status === "running" && !isHeld && pointer && <Pointer x={pointer.x} y={pointer.y} />}
      </div>
      <p className="culmen-live-view__status" role="status" tabIndex={-1} ref={text}>
        {statusText()}
      </p>
    </section>
  );
}

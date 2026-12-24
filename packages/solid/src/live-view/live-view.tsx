import {
  createEffect,
  createSignal,
  createUniqueId,
  omit,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announce,
  announceChanges,
  canControl,
  liveViewMessages,
  type ChangeDetails,
  type LiveViewControl,
  screenNews,
  screenNodes,
  screenText,
  type LiveViewStatus,
  type ScreenInput,
  type ScreenNode,
  type ScreenPoint,
} from "@culmen/core";
import { navigationIcon, takeoverIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { callHandler, changeFrom } from "../change.ts";
import { createFocusReturn } from "../focus-return.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ScreenTree } from "./screen-tree.tsx";

export type LiveViewChangeReason = "take-over-press" | "give-back-press";

export interface LiveViewProps extends Omit<JSX.HTMLAttributes<HTMLElement>, "title"> {
  title: string;
  address?: string;
  agent?: string;
  activity?: string;
  status?: LiveViewStatus;
  control?: LiveViewControl;
  defaultControl?: LiveViewControl;
  onControlChange?: (
    control: LiveViewControl,
    details: ChangeDetails<LiveViewChangeReason>,
  ) => void;
  onRetry?: () => void;
  pointer?: ScreenPoint | undefined;
  tree?: readonly ScreenNode[] | undefined;
  focused?: string | undefined;
  onScreenInput?: ((input: ScreenInput) => void) | undefined;
  children?: JSX.Element;
}

export function LiveView(props: LiveViewProps) {
  const { t } = useMessages(liveViewMessages);
  const rest = omit(
    props,
    "title",
    "address",
    "agent",
    "activity",
    "status",
    "control",
    "defaultControl",
    "onControlChange",
    "onRetry",
    "pointer",
    "tree",
    "focused",
    "onScreenInput",
    "children",
    "class",
    "onFocusIn",
    "onFocusOut",
    "ref",
  );
  const titleId = createUniqueId();
  const [ownControl, setOwnControl] = createSignal(untrack(() => props.defaultControl ?? "agent"));
  const status = () => props.status ?? "running";
  const isHeld = () => canControl(status()) && (props.control ?? ownControl()) === "person";
  const canRetry = () => status() === "failed" && !!props.onRetry;
  let button: HTMLButtonElement | undefined;
  let text!: HTMLParagraphElement;
  let root!: HTMLElement;
  const control = () => (button?.isConnected ? button : text);
  const focus = createFocusReturn(
    () => root,
    () => [status(), isHeld()],
    control,
  );
  createEffect(
    () => canControl(status()),
    (isOpen) => {
      if (!isOpen) setOwnControl("agent");
    },
  );

  const takesFocus = (node: ScreenNode) =>
    root.contains(document.activeElement) &&
    !!document.activeElement?.closest(".culmen-live-view__tree") &&
    untrack(() => isHeld() && screenNodes([node]).some(({ id }) => id === props.focused));
  let seen = untrack(() => props.tree);
  createEffect(
    () => props.tree,
    (tree) => {
      if (seen && tree)
        for (const node of screenNews(seen, tree).filter((news) => !takesFocus(news)))
          announce(screenText(node), {
            topic: `${titleId}-${node.id}`,
            level: node.role === "status" ? "full" : "brief",
            from: root,
          });
      seen = tree;
    },
  );
  onSettled(() =>
    announceChanges(text, () => ({
      priority: untrack(() => isHeld() || status() !== "running") ? "next" : "whenever",
    })),
  );

  const press = (event: MouseEvent) => {
    if (event.detail > 1) return;
    if (canRetry()) return props.onRetry?.();
    const next = isHeld() ? "agent" : "person";
    const details = changeFrom(next === "person" ? "take-over-press" : "give-back-press", event);
    props.onControlChange?.(next, details);
    if (!details.canceled) setOwnControl(next);
  };

  const statusText = () => {
    const agent = props.agent ?? t("liveView.agent");
    if (isHeld()) return t("liveView.held", { agent });
    if (status() === "running" && props.activity) return props.activity;
    return t(`liveView.${status()}`, { agent });
  };

  return (
    <section
      {...rest}
      ref={[props.ref, (element) => (root = element)]}
      class={["culmen-live-view", props.class]}
      aria-labelledby={titleId}
      data-status={status()}
      data-control={isHeld() ? "person" : "agent"}
      onFocusIn={(event) => {
        focus.enter(event);
        callHandler(props.onFocusIn, event);
      }}
      onFocusOut={(event) => {
        focus.leave();
        callHandler(props.onFocusOut, event);
      }}
    >
      <div class="culmen-live-view__bar">
        <p class="culmen-live-view__title" id={titleId}>
          {props.title}
        </p>
        <Show when={props.address}>
          <p class="culmen-live-view__address">{props.address}</p>
        </Show>
        <Show when={canControl(status()) || canRetry()}>
          <Button
            ref={button}
            class="culmen-live-view__control"
            variant={isHeld() ? "solid" : "outline"}
            size="sm"
            {...(canRetry() ? {} : { startIcon: takeoverIcon })}
            onClick={press}
            onKeyDown={ignoreHeldEnter}
          >
            {t(
              canRetry() ? "liveView.retry" : isHeld() ? "liveView.giveBack" : "liveView.takeOver",
            )}
          </Button>
        </Show>
      </div>
      <div class="culmen-live-view__screen">
        <div
          class="culmen-live-view__content"
          inert={!isHeld()}
          aria-hidden={props.tree ? "true" : undefined}
        >
          {props.children}
        </div>
        <Show when={props.tree}>
          {(tree) => (
            <ScreenTree
              tree={tree()}
              focused={props.focused}
              held={isHeld()}
              onInput={(input) => props.onScreenInput?.(input)}
              onRelease={() => control().focus()}
            />
          )}
        </Show>
        <Show when={status() === "running" && !isHeld() && props.pointer}>
          {(point) => (
            <div
              class="culmen-live-view__pointer"
              aria-hidden="true"
              style={{
                "--culmen-live-view-x": `${point().x}`,
                "--culmen-live-view-y": `${point().y}`,
              }}
            >
              <Icon class="culmen-live-view__cursor" icon={navigationIcon} size="sm" decorative />
            </div>
          )}
        </Show>
      </div>
      <p class="culmen-live-view__status" role="status" tabindex="-1" ref={text}>
        {statusText()}
      </p>
    </section>
  );
}

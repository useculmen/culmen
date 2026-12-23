import { createEffect, createSignal, createUniqueId, omit, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  canControl,
  liveViewMessages,
  type ChangeDetails,
  type LiveViewControl,
  type LiveViewStatus,
  type ScreenPoint,
} from "@culmen/core";
import { navigationIcon, takeoverIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { callHandler, changeFrom } from "../change.ts";
import { createFocusReturn } from "../focus-return.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";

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
  const focus = createFocusReturn(
    () => root,
    () => [status(), isHeld()],
    () => (button?.isConnected ? button : text),
  );
  createEffect(
    () => canControl(status()),
    (isOpen) => {
      if (!isOpen) setOwnControl("agent");
    },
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
        <div class="culmen-live-view__content" inert={!isHeld()}>
          {props.children}
        </div>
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

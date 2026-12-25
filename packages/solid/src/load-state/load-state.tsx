import { createEffect, createMemo, createSignal, omit, onSettled, Show } from "solid-js";
import { isServer, type JSX } from "@solidjs/web";
import { sharedConfig } from "solid-js/internal";
import {
  loadView,
  type LoadStatus,
  loadStateMessages,
  announce,
  dateFormat,
  loaderDelay,
} from "@culmen/core";
import { Alert } from "../alert/alert.tsx";
import { Button } from "../button/button.tsx";
import { Empty, type EmptyProps } from "../empty/empty.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Spinner } from "../spinner/spinner.tsx";

export interface LoadStateProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  status: LoadStatus;
  empty: boolean;
  filtered?: boolean | undefined;
  label: string;
  emptyState?: JSX.Element;
  placeholder?: JSX.Element;
  onRetry?: (() => void) | undefined;
  onClear?: (() => void) | undefined;
  loadedAt?: Date | undefined;
  headingLevel?: NonNullable<EmptyProps["headingLevel"]>;
  children: JSX.Element;
}

const lastLoaded = (at: Date, locale: string | undefined) => {
  const isToday = at.toDateString() === new Date().toDateString();
  return dateFormat(
    locale,
    isToday ? { timeStyle: "short" } : { dateStyle: "medium", timeStyle: "short" },
  ).format(at);
};

export function LoadState(props: LoadStateProps) {
  const { t, locale } = useMessages(loadStateMessages);
  const rest = omit(
    props,
    "status",
    "empty",
    "filtered",
    "label",
    "emptyState",
    "placeholder",
    "onRetry",
    "onClear",
    "loadedAt",
    "headingLevel",
    "children",
    "class",
    "ref",
  );
  let root!: HTMLDivElement;
  const view = createMemo(() => loadView(props));
  const hasContent = () => view() === "content" || view() === "updating" || view() === "stale";

  const [isSlow, setSlow] = createSignal(false);
  createEffect(
    () => view() === "updating",
    (isUpdating) => {
      if (!isUpdating) return;
      const timer = setTimeout(() => setSlow(true), loaderDelay);
      return () => {
        clearTimeout(timer);
        setSlow(false);
      };
    },
  );

  const words = createMemo(() => {
    if (view() === "failed") return t("loadState.failed", { name: props.label });
    if (view() === "stale") return t("loadState.stale", { name: props.label });
    if (view() === "no-match") return t("loadState.noMatch");
    return undefined;
  });
  createEffect(
    () => ({ text: words(), isFailure: view() === "failed" }),
    ({ text, isFailure }) => {
      if (text === undefined) return;
      return announce(text, {
        from: root,
        topic: root,
        priority: isFailure ? "now" : "whenever",
        level: "brief",
      });
    },
  );

  const [isInBrowser, setInBrowser] = createSignal(!(sharedConfig.hydrating || isServer));
  onSettled(() => void setInBrowser(true));
  const loaded = () => {
    const at = props.loadedAt;
    if (!isInBrowser() || !at || Number.isNaN(at.getTime())) return;
    return t("loadState.loadedAt", { time: lastLoaded(at, locale()) });
  };

  const leave = (act: (() => void) | undefined) => {
    root.focus({ preventScroll: true });
    act?.();
  };

  return (
    <div
      {...rest}
      ref={[props.ref, (element) => (root = element)]}
      class={["culmen-load-state", props.class]}
      role="region"
      aria-label={props.label}
      aria-busy={view() === "placeholder" ? "true" : undefined}
      tabindex="-1"
      data-view={view()}
    >
      <Show when={view() === "stale"}>
        <Alert.Root variant="warning" class="culmen-load-state__stale">
          <Alert.Title>{t("loadState.stale", { name: props.label })}</Alert.Title>
          <Show when={loaded()}>
            <Alert.Description>{loaded()}</Alert.Description>
          </Show>
          <Show when={props.onRetry}>
            <Alert.Actions>
              <Button variant="outline" size="sm" onClick={() => leave(props.onRetry)}>
                {t("loadState.retry")}
              </Button>
            </Alert.Actions>
          </Show>
        </Alert.Root>
      </Show>
      <Show when={view() === "placeholder"}>
        {props.placeholder ?? (
          <Spinner
            class="culmen-load-state__placeholder"
            label={t("loadState.loading", { name: props.label })}
          />
        )}
      </Show>
      <Show when={view() === "failed"}>
        <Empty
          class="culmen-load-state__failed"
          title={t("loadState.failed", { name: props.label })}
          headingLevel={props.headingLevel ?? 3}
          actions={
            props.onRetry ? (
              <Button onClick={() => leave(props.onRetry)}>{t("loadState.retry")}</Button>
            ) : undefined
          }
        />
      </Show>
      <Show when={view() === "no-match"}>
        <Empty
          class="culmen-load-state__no-match"
          title={t("loadState.noMatch")}
          headingLevel={props.headingLevel ?? 3}
          actions={
            props.onClear ? (
              <Button variant="outline" onClick={() => leave(props.onClear)}>
                {t("loadState.clear")}
              </Button>
            ) : undefined
          }
        />
      </Show>
      <Show when={view() === "empty"}>{props.emptyState}</Show>
      <Show when={hasContent()}>
        <div class="culmen-load-state__content">{props.children}</div>
      </Show>
      <Show when={isSlow() && view() === "updating"}>
        <p class="culmen-load-state__updating">{t("loadState.updating")}</p>
      </Show>
    </div>
  );
}

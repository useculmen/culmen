import { isServer, type JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, merge, omit, onSettled, Show } from "solid-js";
import { sharedConfig } from "solid-js/internal";
import { followsClock, subscribeClock, timeView, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/time";
import { useMessages } from "../locale/locale.tsx";

type TimeSpecProps = SpecProps<typeof spec>;

export type TimeFormat = NonNullable<TimeSpecProps["format"]>;

export interface TimeProps
  extends
    TimeSpecProps,
    Omit<JSX.TimeHTMLAttributes<HTMLTimeElement>, "children" | "datetime" | keyof TimeSpecProps> {
  value: string | number | Date;
  timeZone?: string | undefined;
}

export function Time(props: TimeProps) {
  const { locale } = useMessages({});
  const merged = merge({ format: "date" } as const, props);
  const rest = omit(merged, "value", "format", "timeZone", "class");
  const [isLocal, setLocal] = createSignal(!(isServer || sharedConfig.hydrating));
  const [ticks, setTicks] = createSignal(0);
  onSettled(() => {
    setLocal(true);
  });
  createEffect(
    () => isLocal() && followsClock(merged.format),
    (follows) => (follows ? subscribeClock(() => setTicks((count) => count + 1)) : undefined),
  );
  const view = createMemo(() => {
    ticks();
    return timeView(merged.value, {
      format: merged.format,
      locale: locale(),
      timeZone: merged.timeZone,
      isLocal: isLocal(),
    });
  });
  const time = () => (
    <Show when={view()}>
      {(shown) => (
        <time
          title={shown().title}
          {...rest}
          class={["culmen-time", merged.class]}
          datetime={shown().dateTime}
          aria-live={followsClock(merged.format) ? "off" : undefined}
        >
          {shown().text}
        </time>
      )}
    </Show>
  );
  return (
    <Show when={isLocal()} fallback={time()}>
      {time()}
    </Show>
  );
}

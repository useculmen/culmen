import { createEffect, createMemo, createSignal, omit, onCleanup, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { createTypingAnnouncer, describeTyping, typingIndicatorMessages } from "@culmen/core";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface TypingIndicatorProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  names: readonly string[];
}

export function TypingIndicator(props: TypingIndicatorProps) {
  const { locale, t } = useMessages(typingIndicatorMessages);
  const rest = omit(props, "names", "class");
  const [announcement, setAnnouncement] = createSignal("");
  const label = createMemo(() => describeTyping(props.names, t, locale()));
  const announcer = createTypingAnnouncer(setAnnouncement);
  createEffect(label, announcer.update);
  onCleanup(announcer.dispose);
  return (
    <div {...rest} class={["culmen-typing-indicator", props.class]}>
      <Show when={label()}>
        <span class="culmen-typing-indicator__dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span class="culmen-typing-indicator__label">{label()}</span>
      </Show>
      <LiveRegion>{announcement()}</LiveRegion>
    </div>
  );
}

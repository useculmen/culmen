import { createEffect, createMemo, For, omit, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import { agentPresenceMessages } from "@culmen/core";
import type { AgentPosition } from "@culmen/core/engines/bridge";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

export interface AgentPresenceProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  agents: readonly AgentPosition[];
}

const place = (frame: HTMLElement, target: HTMLElement) => {
  const { x, y, width, height } = target.getBoundingClientRect();
  const isShown = target.isConnected && width > 0 && height > 0;
  frame.style.visibility = isShown ? "" : "hidden";
  if (!isShown) return;
  frame.style.translate = `${x}px ${y}px`;
  frame.style.inlineSize = `${width}px`;
  frame.style.blockSize = `${height}px`;
  frame.toggleAttribute("data-below", y < (frame.firstElementChild as HTMLElement).offsetHeight);
};

export function AgentPresence(props: AgentPresenceProps) {
  const { t } = useMessages(agentPresenceMessages);
  const speaker = createSpeaker(() => ({
    priority: untrack(() => props.agents.some(({ status }) => status === "waiting"))
      ? "next"
      : "whenever",
  }));
  const rest = omit(props, "agents", "class");
  let root!: HTMLDivElement;
  const nameOf = ({ agent }: AgentPosition) => agent.name ?? t("agentPresence.unnamed");
  const status = createMemo(() =>
    props.agents
      .map((position) => t(`agentPresence.${position.status}`, { agent: nameOf(position) }))
      .join(". "),
  );

  createEffect(
    () => props.agents,
    (agents) => {
      if (root.matches(":popover-open")) root.hidePopover();
      if (agents.length === 0) return;
      const frames = root.querySelectorAll<HTMLElement>(".culmen-agent-presence__agent");
      let next = 0;
      const placeAll = () => {
        for (const [index, { element }] of agents.entries()) place(frames[index]!, element);
        next = requestAnimationFrame(placeAll);
      };
      root.showPopover();
      placeAll();
      return () => cancelAnimationFrame(next);
    },
  );

  return (
    <div {...rest} ref={root} class={["culmen-agent-presence", props.class]} popover="manual">
      <p class="culmen-agent-presence__status" role="status" ref={speaker}>
        {status()}
      </p>
      <For each={props.agents} keyed={({ agent }) => agent.id}>
        {(position) => (
          <div
            class="culmen-agent-presence__agent"
            data-status={position().status}
            aria-hidden="true"
          >
            <span class="culmen-agent-presence__name" dir="auto">
              {nameOf(position())}
            </span>
          </div>
        )}
      </For>
    </div>
  );
}

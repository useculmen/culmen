"use client";

import { agentPresenceMessages } from "@culmen/core";
import type { AgentPosition } from "@culmen/core/engines/bridge";
import { useLayoutEffect, useMemo, useRef } from "react";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { useSpeaker } from "../speak.ts";
import { useKept } from "../use-kept.ts";
import type { AgentPresenceProps } from "./types.ts";

const place = (frame: HTMLElement, target: HTMLElement) => {
  const { x, y, width, height } = target.getBoundingClientRect();
  const isShown = width > 0 && height > 0;
  frame.style.visibility = isShown ? "" : "hidden";
  if (!isShown) return;
  frame.style.translate = `${x}px ${y}px`;
  frame.style.inlineSize = `${width}px`;
  frame.style.blockSize = `${height}px`;
  frame.toggleAttribute("data-below", y < (frame.firstElementChild as HTMLElement).offsetHeight);
};

export function AgentPresence({ agents: given, className, ref, ...rest }: AgentPresenceProps) {
  const agents = useKept(given);
  const { t } = useMessages(agentPresenceMessages);
  const speaker = useSpeaker<HTMLParagraphElement>(() => ({
    priority: agents.some(({ status }) => status === "waiting") ? "next" : "whenever",
  }));
  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const nameOf = ({ agent }: AgentPosition) => agent.name ?? t("agentPresence.unnamed");

  useLayoutEffect(() => {
    const layer = root.current!;
    if (agents.length === 0) return;
    const frames = layer.querySelectorAll<HTMLElement>(".culmen-agent-presence__agent");
    let next = 0;
    const placeAll = () => {
      agents.forEach(({ element }, index) => place(frames[index]!, element));
      next = requestAnimationFrame(placeAll);
    };
    layer.showPopover();
    placeAll();
    return () => {
      cancelAnimationFrame(next);
      if (layer.matches(":popover-open")) layer.hidePopover();
    };
  }, [agents]);

  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-agent-presence", className)}
      popover="manual"
    >
      <p className="culmen-agent-presence__status" role="status" ref={speaker}>
        {agents
          .map((position) => t(`agentPresence.${position.status}`, { agent: nameOf(position) }))
          .join(". ")}
      </p>
      {agents.map((position) => (
        <div
          key={position.agent.id}
          className="culmen-agent-presence__agent"
          data-status={position.status}
          aria-hidden="true"
        >
          <span className="culmen-agent-presence__name" dir="auto">
            {nameOf(position)}
          </span>
        </div>
      ))}
    </div>
  );
}

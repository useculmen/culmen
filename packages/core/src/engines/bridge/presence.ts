import { elementOf } from "@ui-sdk/core/observe";
import type { Actor } from "../runs/events.ts";
import { nameOf } from "./watch.ts";

export interface AgentPosition {
  agent: Actor;
  element: HTMLElement;
  status: "running" | "waiting";
}

export interface OperatorPresence {
  current: () => readonly AgentPosition[];
  subscribe: (listener: () => void) => () => void;
}

interface Step {
  ref: string;
  action: string;
  args?: readonly unknown[];
}

interface Held extends AgentPosition {
  call: object;
}

const lingerTime = 1200;

const isReachable = (element: Element) =>
  !element.closest("[inert]") && element.getClientRects().length > 0;

const buttons = 'button, [role="button"], [role^="menuitem"]';

const contentOf = (element: Element) =>
  document.getElementById(element.getAttribute("aria-controls") ?? "") ?? element;

const buttonsNamed = (name: string, holder: Element) => {
  const named = [...holder.querySelectorAll<HTMLElement>(buttons)]
    .filter((element) => isReachable(element) && !element.closest("[data-agent-hidden]"))
    .map((element) => ({ element, name: nameOf(element).toLowerCase() }));
  const exact = named.filter((button) => button.name === name.toLowerCase());
  return exact.length > 0
    ? exact
    : named.filter((button) => button.name.includes(name.toLowerCase()));
};

const holderOf = (ref: string) => {
  try {
    return elementOf(ref);
  } catch {
    return undefined;
  }
};

const find = ({ ref, action, args }: Step) => {
  const holder = holderOf(ref);
  if (!holder) return undefined;
  const [name] = args ?? [];
  if (action === "press" && typeof name === "string") {
    const [button, ...others] = buttonsNamed(name, contentOf(holder));
    if (button) return others.length > 0 ? undefined : button.element;
  }
  return isReachable(holder) ? holder : undefined;
};

export const createPresence = () => {
  const positions = new Map<string, Held>();
  const leaving = new Map<string, ReturnType<typeof setTimeout>>();
  const listeners = new Set<() => void>();
  let current: readonly AgentPosition[] = [];

  const update = () => {
    current = [...positions.values()].map(({ agent, element, status }) => ({
      agent,
      element,
      status,
    }));
    for (const listener of listeners) listener();
  };

  const stay = (id: string) => {
    clearTimeout(leaving.get(id));
    leaving.delete(id);
  };

  return {
    show: (agent: Actor, step: Step, call: object) => {
      const held = positions.get(agent.id);
      if (held?.status === "waiting" && held.call !== call) return;
      const element = find(step);
      stay(agent.id);
      if (!element) {
        if (positions.delete(agent.id)) update();
        return;
      }
      positions.set(agent.id, { agent, element, status: "running", call });
      update();
    },
    setStatus: (id: string, status: AgentPosition["status"], call: object) => {
      const position = positions.get(id);
      if (position?.call !== call || position.status === status) return;
      positions.set(id, { ...position, status });
      update();
    },
    leave: (id: string, call: object) => {
      if (positions.get(id)?.call !== call) return;
      stay(id);
      leaving.set(
        id,
        setTimeout(() => {
          leaving.delete(id);
          positions.delete(id);
          update();
        }, lingerTime),
      );
    },
    clear: () => {
      for (const id of leaving.keys()) stay(id);
      if (positions.size === 0) return;
      positions.clear();
      update();
    },
    view: {
      current: () => current,
      subscribe: (listener: () => void) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    } satisfies OperatorPresence,
  };
};

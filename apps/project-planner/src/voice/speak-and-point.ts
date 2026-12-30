import { createOperator } from "@culmen/core/engines/bridge";
import { createRunLog } from "@culmen/core/engines/runs";
import {
  createPointing,
  operateByVoice,
  type PointedThing,
} from "@culmen/core/engines/voice-operator";
import type { VoiceTransport } from "@culmen/core/engines/voice-session";
import { onCleanup } from "solid-js";
import type { Planner } from "../plan/planner.ts";
import { createProposals } from "../plan/proposals.ts";

export const createSpeakAndPoint = (planner: Planner, service: () => Promise<VoiceTransport>) => {
  const { staged, actions } = createProposals(planner);
  const operator = createOperator();
  operator.offer(actions);
  onCleanup(operator.destroy);

  const taskAt = (element: Element): PointedThing | undefined => {
    const holder = element.closest<HTMLElement>("[data-task], [data-card]");
    const task = planner.find(holder?.dataset.task ?? holder?.dataset.card ?? null);
    if (!holder || !task) return undefined;
    return {
      element: holder,
      reference: { surface: "plan", kind: "items", items: [task.id], label: task.label },
    };
  };

  const pointing = createPointing({ thingAt: taskAt });

  return {
    staged,
    log: createRunLog(),
    transport: async () =>
      operateByVoice(await service(), {
        operator,
        agent: { id: "planner", name: "Planner" },
        pointing,
      }),
  };
};

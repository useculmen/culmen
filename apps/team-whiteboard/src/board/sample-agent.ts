import type { Operator } from "@culmen/core/engines/bridge";

const nextSteps = {
  objects: [
    { kind: "frame", name: "next", text: "What to try next" },
    { kind: "note", frame: "next", text: "Ask for the team at sign-up", color: "pink" },
    { kind: "note", frame: "next", text: "Start with a sample project", color: "pink" },
  ],
};

export const suggestNextSteps = async (operator: Operator) => {
  const tools = operator.agent({ id: "planner", name: "Planner" }).tools();
  await tools.find(({ name }) => name === "addObjects")!.run(nextSteps);
};

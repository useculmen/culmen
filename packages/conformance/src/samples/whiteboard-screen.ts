import type { Operator } from "@culmen/core/engines/bridge";

const nextSteps = {
  objects: [
    { kind: "frame", name: "next", text: "What to try next" },
    { kind: "note", frame: "next", text: "Import real files in the tests", color: "yellow" },
    { kind: "note", frame: "next", text: "Ask the beta group sooner", color: "green" },
    { kind: "connector", from: "plan", to: "ready" },
    { kind: "connector", from: "ready", to: "ship", text: "Yes" },
  ],
};

export const suggestNextSteps = async (operator: Operator) => {
  const tools = operator.agent({ id: "planner", name: "Planner" }).tools();
  const run = (name: string, input: Record<string, unknown>) =>
    tools.find((tool) => tool.name === name)!.run(input);
  await run("addObjects", nextSteps);
  await run("changeObjects", { objects: [{ id: "title", text: "Release 2.0" }] });
};

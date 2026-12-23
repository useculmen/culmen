import "@culmen/css/agent-presence.css";
import "@culmen/css/button.css";
import "@culmen/css/text-field.css";
import type { AgentPosition } from "@culmen/core/engines/bridge";
import spec from "@culmen/core/specs/agent-presence";
import { createSignal, onSettled } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { AgentPresence } from "./agent-presence.tsx";

const meta = {
  title: "Components/Agents/AgentPresence",
  component: AgentPresence,
  parameters: { spec },
  args: { agents: [] },
  render: (args) => {
    const [agents, setAgents] = createSignal<readonly AgentPosition[]>([]);
    let form!: HTMLFormElement;
    onSettled(() => {
      setAgents([
        {
          agent: { kind: "agent", id: "planner", name: "Planner" },
          element: form.querySelector("input")!,
          status: "running",
        },
        {
          agent: { kind: "agent", id: "buyer", name: "Buyer" },
          element: form.querySelector("button")!,
          status: "waiting",
        },
      ]);
    });
    return (
      <form
        ref={form}
        style={{ display: "grid", gap: "2rem", "inline-size": "20rem", "justify-items": "start" }}
      >
        <TextField label="Project name" defaultValue="Atlas" />
        <Button type="submit">Place order</Button>
        <AgentPresence {...args} agents={agents()} />
      </form>
    );
  },
} satisfies Meta<typeof AgentPresence>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

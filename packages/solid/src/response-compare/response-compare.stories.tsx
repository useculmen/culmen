import "@culmen/css/markdown.css";
import "@culmen/css/response-compare.css";
import type { ComparedResponse } from "@culmen/core";
import spec from "@culmen/core/specs/response-compare";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Markdown } from "../markdown/markdown.tsx";
import { ResponseCompare } from "./response-compare.tsx";

const responses: readonly (ComparedResponse & { text: string })[] = [
  {
    id: "swift",
    label: "Swift 2",
    description: "1.2 s",
    text: "Pin the list to its end while the reader is there, and stop once they scroll up.",
  },
  {
    id: "deep",
    label: "Deep 2",
    description: "8 s",
    text: "Follow the newest response only while the reader is at the end.\n\n- Keep their place when older messages load.\n- Offer a way back to the newest one.",
  },
  {
    id: "small",
    label: "Small",
    description: "4 s",
    text: "Set `overflow-anchor: auto` on the list and scroll to the end after each message.",
  },
];

function Compared(props: { count: number }) {
  const [primary, setPrimary] = createSignal<string | null>("deep");
  return (
    <ResponseCompare
      aria-label="Responses to your question"
      responses={responses.slice(0, props.count)}
      primary={primary()}
      onPrimaryChange={setPrimary}
      style={{ "inline-size": "min(60rem, 100vi - 2rem)" }}
    >
      {(response) => <Markdown>{response().text}</Markdown>}
    </ResponseCompare>
  );
}

const meta = {
  title: "Components/Conversation/ResponseCompare",
  component: ResponseCompare,
  parameters: { spec, layout: "padded" },
} satisfies Meta<typeof ResponseCompare>;

export default meta;

type Story = StoryObj;

export const Playground: Story = { render: () => <Compared count={2} /> };

export const ThreeModels: Story = {
  parameters: { screenshot: { width: 992, height: 480 } },
  render: () => <Compared count={3} />,
};

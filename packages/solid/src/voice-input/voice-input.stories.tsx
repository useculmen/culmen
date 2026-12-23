import "@culmen/css/text-area.css";
import "@culmen/css/voice-input.css";
import spec from "@culmen/core/specs/voice-input";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { TextArea } from "../text-area/text-area.tsx";
import { VoiceInput } from "./voice-input.tsx";

const meta = {
  title: "Components/Conversation/VoiceInput",
  component: VoiceInput,
  parameters: { spec },
  args: { onRecord: fn() },
} satisfies Meta<typeof VoiceInput>;

export default meta;

type Story = StoryObj<typeof meta>;

const writeDown = () =>
  new Promise<string>((resolve) =>
    setTimeout(() => resolve("Compare the invoices of March and April."), 1200),
  );

export const BesideAField: Story = {
  render: (args) => {
    const [text, setText] = createSignal("");
    return (
      <div style={{ display: "grid", gap: "0.5rem", "inline-size": "min(28rem, 100vw - 2rem)" }}>
        <TextArea
          label="What should the agent do?"
          rows={3}
          value={text()}
          onValueChange={setText}
        />
        <VoiceInput
          {...args}
          onRecord={(sound, duration) => {
            void args.onRecord?.(sound, duration);
            return writeDown().then((written) => {
              setText((before) => [before, written].filter(Boolean).join(" "));
            });
          }}
        />
      </div>
    );
  },
};

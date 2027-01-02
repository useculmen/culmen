import "@culmen/css/emoji-picker.css";

import spec from "@culmen/core/specs/emoji-picker";
import type { SkinTone } from "@culmen/core";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { EmojiPicker } from "./emoji-picker.tsx";

const meta = {
  title: "Components/Forms/EmojiPicker",
  component: EmojiPicker,
  parameters: { spec, docs: { story: { height: "32rem" } } },
} satisfies Meta<typeof EmojiPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const ProjectIcon: Story = {
  render: () => {
    const [icon, setIcon] = createSignal("🚀");
    const [recent, setRecent] = createSignal<readonly string[]>(["🚀", "🎉", "👀"]);
    const [skinTone, setSkinTone] = createSignal<SkinTone>(0);
    return (
      <div
        style={{
          display: "flex",
          "align-items": "center",
          gap: "0.5rem",
          "font-family": "var(--culmen-font-family-text)",
        }}
      >
        <span style={{ "font-size": "var(--culmen-font-size-600)" }}>{icon()}</span>
        <strong>Launch plan</strong>
        <EmojiPicker
          aria-label="Choose an icon for this project"
          size="sm"
          recent={recent()}
          skinTone={skinTone()}
          onSkinToneChange={setSkinTone}
          onSelect={({ character }) => {
            setIcon(character);
            setRecent((used) =>
              [character, ...used.filter((one) => one !== character)].slice(0, 16),
            );
          }}
        />
      </div>
    );
  },
};

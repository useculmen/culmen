import "@culmen/css/emoji-picker.css";

import spec from "@culmen/core/specs/emoji-picker";
import type { SkinTone } from "@culmen/core";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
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
    const [icon, setIcon] = useState("🚀");
    const [recent, setRecent] = useState<readonly string[]>(["🚀", "🎉", "👀"]);
    const [skinTone, setSkinTone] = useState<SkinTone>(0);
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          fontFamily: "var(--culmen-font-family-text)",
        }}
      >
        <span style={{ fontSize: "var(--culmen-font-size-600)" }}>{icon}</span>
        <strong>Launch plan</strong>
        <EmojiPicker
          aria-label="Choose an icon for this project"
          size="sm"
          recent={recent}
          skinTone={skinTone}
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

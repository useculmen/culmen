import "@culmen/css/signature-pad.css";
import spec from "@culmen/core/specs/signature-pad";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { SignaturePad } from "./signature-pad.tsx";

const path =
  "M70 130Q90 40 120 50Q140 60 110 120Q100 150 130 120Q160 90 165 100Q170 130 185 115Q205 90 215 100Q215 130 235 112Q260 60 265 55Q250 140 270 125Q300 95 320 102Q300 130 330 120L420 95M150 150L400 140";

const meta = {
  title: "Components/Forms/SignaturePad",
  component: SignaturePad,
  parameters: { spec },
  args: { label: "Signature", description: "Sign with a finger, pen or mouse." },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "min(26rem, 90vi)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SignaturePad>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Signed: Story = { args: { defaultValue: { type: "drawn", path } } };

export const Typed: Story = { args: { defaultValue: { type: "typed", text: "Ada Lovelace" } } };

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Sign to accept the delivery." },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: { type: "drawn", path } },
};

import "@culmen/css/generative-markdown.css";
import "@culmen/css/alert.css";
import "@culmen/css/grid.css";
import "@culmen/css/number-field.css";
import { generativeMarkdownFixture } from "@culmen/conformance/generative-markdown-fixture";
import spec from "@culmen/core/specs/generative-markdown";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { GenerativeMarkdown } from "./generative-markdown.tsx";

const meta = {
  title: "Components/Agents/GenerativeMarkdown",
  component: GenerativeMarkdown,
  parameters: { spec },
  args: { children: generativeMarkdownFixture, defaultData: { seats: 3 } },
} satisfies Meta<typeof GenerativeMarkdown>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Answer: Story = {
  parameters: {
    ready: ".culmen-generative-markdown:not(:has(.culmen-a2ui-surface__pending))",
  },
};

export const Streaming: Story = {
  args: {
    streaming: true,
    children: generativeMarkdownFixture.slice(0, generativeMarkdownFixture.indexOf("Team") - 4),
  },
};

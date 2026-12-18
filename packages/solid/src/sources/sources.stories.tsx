import "@culmen/css/sources.css";
import spec from "@culmen/core/specs/sources";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Sources } from "./sources.tsx";

const meta = {
  title: "AI/Sources",
  component: Sources,
  parameters: { spec },
  args: {
    sources: [
      {
        title: "The Details disclosure element",
        url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Element/details",
      },
      { title: "Disclosure pattern", url: "https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/" },
      {
        title: "Understanding Success Criterion 2.4.4",
        url: "https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context",
      },
    ],
  },
  render: (args) => (
    <div style={{ "inline-size": "24rem" }}>
      <Sources {...args} />
    </div>
  ),
} satisfies Meta<typeof Sources>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Collapsed: Story = {};

export const Open: Story = { args: { open: true } };

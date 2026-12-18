import "@culmen/css/inline-citation.css";
import spec from "@culmen/core/specs/inline-citation";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { InlineCitation } from "./inline-citation.tsx";

const meta = {
  title: "AI/InlineCitation",
  component: InlineCitation,
  parameters: { spec },
  args: { href: "#story-source-2", "aria-label": "Source 2: Disclosure pattern", children: "2" },
  render: (args) => (
    <div
      style={{
        "inline-size": "24rem",
        color: "var(--culmen-color-fg-default)",
        "font-family": "var(--culmen-font-family-text)",
        "font-size": "var(--culmen-font-size-300)",
      }}
    >
      <p>
        A disclosure button toggles with Enter and Space
        <InlineCitation {...args} />, and its expanded state is exposed with aria-expanded.
      </p>
      <ol>
        <li id="story-source-1">
          <a href="https://developer.mozilla.org/en-US/docs/Web/HTML/Element/details">
            The Details disclosure element
          </a>
        </li>
        <li id="story-source-2">
          <a href="https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/">Disclosure pattern</a>
        </li>
      </ol>
    </div>
  ),
} satisfies Meta<typeof InlineCitation>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InAnswer: Story = {};

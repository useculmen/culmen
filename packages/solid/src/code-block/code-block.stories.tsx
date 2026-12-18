import "@culmen/css/button.css";
import "@culmen/css/code-block.css";
import spec from "@culmen/core/specs/code-block";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { CodeBlock } from "./code-block.tsx";

const meta = {
  title: "AI/CodeBlock",
  component: CodeBlock,
  parameters: { spec },
  args: {
    language: "ts",
    code: 'import { createMarkdownStream } from "@culmen/core/markdown";\n\nconst stream = createMarkdownStream();\nlet text = "";\nfor await (const chunk of response) render(stream((text += chunk)));\nrender(stream(text, true));',
  },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <CodeBlock {...args} />
    </div>
  ),
} satisfies Meta<typeof CodeBlock>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Scrolling: Story = {};

export const Wrapped: Story = { args: { wrap: true } };

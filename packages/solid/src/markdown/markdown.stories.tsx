import "@culmen/css/markdown.css";
import spec from "@culmen/core/specs/markdown";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Markdown } from "./markdown.tsx";

const answer = [
  "## Keep a chat at the newest reply",
  "",
  "Follow new output **only** while the reader is at the bottom. Read the [scroll guide](https://example.com/scroll).",
  "",
  "- Track whether the reader is at the end",
  "- [x] Offer a button to jump back",
  "",
  "```ts",
  "const atEnd = scrollTop + clientHeight >= scrollHeight - 1;",
  "```",
  "",
  "| State | Follows |",
  "|:------|:-------:|",
  "| At end | yes |",
  "| Scrolled up | no |",
  "",
  "> Auto-scroll never moves keyboard focus.",
].join("\n");

const meta = {
  title: "AI/Markdown",
  component: Markdown,
  parameters: { spec },
  args: { children: answer },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <Markdown {...args} />
    </div>
  ),
} satisfies Meta<typeof Markdown>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CompleteAnswer: Story = {};

export const StreamingAnswer: Story = {
  args: { streaming: true, children: answer.slice(0, answer.indexOf("```ts") + 30) },
};

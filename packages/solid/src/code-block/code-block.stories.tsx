import "@culmen/css/icon-button.css";
import "@culmen/css/code-block.css";
import "@culmen/css/markdown.css";
import "@culmen/css/message.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/code-block";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Markdown } from "../markdown/markdown.tsx";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { code, intro, question } from "../story-support/retry-chat.ts";
import { CodeBlock } from "./code-block.tsx";
import { withIcons } from "../story-support/icons.tsx";

const meta = {
  title: "AI/CodeBlock",
  decorators: [withIcons],
  component: CodeBlock,
  parameters: { spec },
  args: { language: "ts", code },
  render: (args) => (
    <Stack style={{ "inline-size": "22rem" }}>
      <CodeBlock {...args} />
    </Stack>
  ),
} satisfies Meta<typeof CodeBlock>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Scrolling: Story = {};

export const Wrapped: Story = { args: { wrap: true } };

export const ShellCommand: Story = {
  args: { language: "sh", code: "# run only the retry tests\npnpm vitest run src/retry.test.ts" },
};

export const InAnswer: Story = {
  render: (args) => (
    <Stack gap="4" style={{ "inline-size": "22rem" }}>
      <Message from="user" author="You">
        {question}
      </Message>
      <Message author="Assistant">
        <Stack gap="3">
          <Markdown>{intro}</Markdown>
          <CodeBlock {...args} />
          <Markdown>
            {"Then call `retry(() => upload(file))` where the upload used to run."}
          </Markdown>
        </Stack>
      </Message>
    </Stack>
  ),
};

const upload = `import { retry } from "./retry.ts";

/*
 * Uploads once, and again while the server is busy.
 */
export async function upload(file: File) {
  const body = new FormData();
  body.set("file", file);
  const message = \`Upload of \${file.name}
failed after three attempts\`;
  const response = await retry(() => fetch("/files", { method: "POST", body }), { attempts: 3 });
  if (!response.ok) throw new Error(message);
  return response.json();
}
`;

export const NumberedAndMarked: Story = {
  args: {
    code: upload,
    fileName: "src/upload.ts",
    lineNumbers: true,
    markedLines: [9, 11],
  },
};

export const WrappedAndNumbered: Story = {
  args: { code: upload, lineNumbers: true, wrap: true, startLine: 96, markedLines: [105] },
};

export const Folded: Story = {
  args: { code: upload, fileName: "src/upload.ts", foldAfter: 5 },
};

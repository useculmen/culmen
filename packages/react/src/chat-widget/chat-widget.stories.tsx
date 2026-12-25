import "@culmen/css/chat-widget.css";
import "@culmen/css/conversation.css";
import "@culmen/css/message.css";
import "@culmen/css/prompt-input.css";
import spec from "@culmen/core/specs/chat-widget";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Conversation } from "../conversation/conversation.tsx";
import { Message } from "../message/message.tsx";
import { PromptInput } from "../prompt-input/prompt-input.tsx";
import { ChatWidget } from "./chat-widget.tsx";
import type { ChatWidgetProps } from "./types.ts";

const meta = {
  title: "Components/Conversation/ChatWidget",
  component: ChatWidget,
  parameters: {
    spec,
    screenshot: { width: 800, height: 640 },
    layout: "fullscreen",
    docs: { story: { height: "40rem", inline: false } },
  },
  args: { title: "Ask Northwind", description: "Usually answers in a minute" },
  render: (args: ChatWidgetProps) => (
    <div style={{ blockSize: "100dvh" }}>
      <ChatWidget
        {...args}
        footer={<PromptInput aria-label="Your question" placeholder="Ask a question" />}
      >
        <Conversation aria-label="Conversation with Northwind">
          <Message author="Assistant">Hi! What can I help you with?</Message>
          <Message from="user" author="You">
            Do you ship to Norway?
          </Message>
          <Message author="Assistant">Yes. It takes four to six working days.</Message>
        </Conversation>
      </ChatWidget>
    </div>
  ),
} satisfies Meta<typeof ChatWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  args: { defaultOpen: true },
  parameters: { phoneHeight: 640 },
};

export const Closed: Story = {
  args: { unread: 2 },
  parameters: { screenshot: { width: 416, height: 240 } },
};

export const Greeting: Story = {
  args: { launcherLabel: "Help", greeting: "Need help choosing a plan? Ask me anything." },
  parameters: { screenshot: { width: 416, height: 240 } },
};

export const StartCorner: Story = { args: { align: "start", defaultOpen: true } };

export const Large: Story = {
  args: { defaultOpen: true, defaultView: "large" },
  parameters: { screenshot: { width: 1100, height: 640 } },
};

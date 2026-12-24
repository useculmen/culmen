import "@culmen/css/button.css";
import "@culmen/css/heading.css";
import "@culmen/css/link-list.css";
import "@culmen/css/split-view.css";
import "@culmen/css/text.css";
import spec from "@culmen/core/specs/split-view";
import { useState, type CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button.tsx";
import { Heading } from "../heading/heading.tsx";
import { LinkList } from "../link-list/index.ts";
import { Text } from "../text/text.tsx";
import { SplitView } from "./index.ts";

const threads = [
  { id: "launch", subject: "Launch date for the retry fix", body: "Can we ship it on Thursday?" },
  { id: "invoice", subject: "Invoice 2041 is ready", body: "It is due on the 30th." },
  { id: "offsite", subject: "Offsite agenda", body: "Add topics by Friday." },
];

function Mail({ open }: { open?: string }) {
  const [openId, setOpenId] = useState(open ?? null);
  const thread = threads.find((entry) => entry.id === openId);
  return (
    <div style={{ inlineSize: "42rem", blockSize: "14rem" }}>
      <SplitView.Root
        open={thread !== undefined}
        style={{ "--culmen-split-view-list-size": "16rem" } as CSSProperties}
      >
        <SplitView.List>
          <LinkList.Root aria-label="Conversations" style={{ padding: "0.5rem" }}>
            {threads.map((entry) => (
              <LinkList.Item
                key={entry.id}
                href={`#conversation=${entry.id}`}
                current={openId === entry.id}
                onClick={() => setOpenId(entry.id)}
              >
                {entry.subject}
              </LinkList.Item>
            ))}
          </LinkList.Root>
        </SplitView.List>
        <SplitView.Detail>
          <div style={{ display: "grid", gap: "0.5rem", padding: "1rem" }}>
            {thread ? (
              <>
                <Heading level={2} size="sm">
                  {thread.subject}
                </Heading>
                <Text>{thread.body}</Text>
                <div>
                  <Button variant="outline" size="sm" onClick={() => setOpenId(null)}>
                    Back to the list
                  </Button>
                </div>
              </>
            ) : (
              <Text tone="muted">No conversation open.</Text>
            )}
          </div>
        </SplitView.Detail>
      </SplitView.Root>
    </div>
  );
}

const meta = {
  title: "Components/Layout/SplitView",
  component: SplitView.Root,
  parameters: { spec, screenshot: { width: 720, height: 280 }, phoneHeight: 280 },
} satisfies Meta<typeof SplitView.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const RecordOpen: Story = { render: () => <Mail open="launch" /> };

export const NothingOpen: Story = { render: () => <Mail /> };

import "@culmen/css/button.css";
import "@culmen/css/heading.css";
import "@culmen/css/link-list.css";
import "@culmen/css/split-view.css";
import "@culmen/css/text.css";
import spec from "@culmen/core/specs/split-view";
import { createSignal, For, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Heading } from "../heading/heading.tsx";
import { LinkList } from "../link-list/link-list.tsx";
import { Text } from "../text/text.tsx";
import { SplitView } from "./split-view.tsx";

const threads = [
  { id: "launch", subject: "Launch date for the retry fix", body: "Can we ship it on Thursday?" },
  { id: "invoice", subject: "Invoice 2041 is ready", body: "It is due on the 30th." },
  { id: "offsite", subject: "Offsite agenda", body: "Add topics by Friday." },
];

function Mail(props: { open?: string; inlineSize: string }) {
  const [openId, setOpenId] = createSignal(() => props.open ?? null);
  const thread = () => threads.find((entry) => entry.id === openId());
  return (
    <div style={{ "inline-size": props.inlineSize, "block-size": "14rem" }}>
      <SplitView.Root
        open={thread() !== undefined}
        style={{ "--culmen-split-view-list-size": "16rem" }}
      >
        <SplitView.List>
          <LinkList.Root aria-label="Conversations" style={{ padding: "0.5rem" }}>
            <For each={threads}>
              {(entry) => (
                <LinkList.Item
                  href={`#conversation=${entry.id}`}
                  current={openId() === entry.id}
                  onClick={() => setOpenId(entry.id)}
                >
                  {entry.subject}
                </LinkList.Item>
              )}
            </For>
          </LinkList.Root>
        </SplitView.List>
        <SplitView.Detail>
          <div style={{ display: "grid", gap: "0.5rem", padding: "1rem" }}>
            <Show when={thread()} fallback={<Text tone="muted">No conversation open.</Text>}>
              {(open) => (
                <>
                  <Heading level={2} size="sm">
                    {open().subject}
                  </Heading>
                  <Text>{open().body}</Text>
                  <div>
                    <Button variant="outline" size="sm" onClick={() => setOpenId(null)}>
                      Back to the list
                    </Button>
                  </div>
                </>
              )}
            </Show>
          </div>
        </SplitView.Detail>
      </SplitView.Root>
    </div>
  );
}

const meta = {
  title: "Components/Layout/SplitView",
  component: SplitView.Root,
  parameters: { spec },
} satisfies Meta<typeof SplitView.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SideBySide: Story = {
  parameters: { screenshot: { width: 720, height: 280 } },
  render: () => <Mail open="launch" inlineSize="42rem" />,
};

export const NarrowList: Story = { render: () => <Mail inlineSize="20rem" /> };

export const NarrowDetail: Story = { render: () => <Mail open="launch" inlineSize="20rem" /> };

import "@culmen/css/button.css";
import "@culmen/css/heading.css";
import "@culmen/css/link-list.css";
import "@culmen/css/split-view.css";
import "@culmen/css/text.css";
import { createSignal, For, Show } from "solid-js";
import { Button } from "../button/button.tsx";
import { Heading } from "../heading/heading.tsx";
import { LinkList } from "../link-list/link-list.tsx";
import { Text } from "../text/text.tsx";
import { SplitView } from "./split-view.tsx";

const threads = [
  { id: "launch", subject: "Launch date", body: "Can we ship it on Thursday?" },
  { id: "invoice", subject: "Invoice 2041 is ready", body: "It is due on the 30th." },
];

export function Example() {
  const [openId, setOpenId] = createSignal<string | null>("launch");
  const thread = () => threads.find(({ id }) => id === openId());
  return (
    <SplitView.Root open={thread() !== undefined}>
      <SplitView.List>
        <LinkList.Root aria-label="Conversations">
          <For each={threads} keyed={(entry) => entry.id}>
            {(entry) => (
              <LinkList.Item
                href={`#${entry().id}`}
                current={openId() === entry().id}
                onClick={() => setOpenId(entry().id)}
              >
                {entry().subject}
              </LinkList.Item>
            )}
          </For>
        </LinkList.Root>
      </SplitView.List>
      <SplitView.Detail>
        <Show when={thread()} fallback={<Text tone="muted">No conversation open.</Text>}>
          {(open) => (
            <>
              <Heading level={2}>{open().subject}</Heading>
              <Text>{open().body}</Text>
              <Button variant="outline" onClick={() => setOpenId(null)}>
                Back to the list
              </Button>
            </>
          )}
        </Show>
      </SplitView.Detail>
    </SplitView.Root>
  );
}

import "@culmen/css/scroll-area.css";
import "@culmen/css/text.css";
import { For } from "solid-js";
import { Text } from "../text/text.tsx";
import { ScrollArea } from "./scroll-area.tsx";

const tags = Array.from({ length: 40 }, (_, index) => `v1.2.${40 - index}`);

export function Example() {
  return (
    <ScrollArea.Root style={{ "block-size": "14rem" }}>
      <ScrollArea.Viewport role="region" aria-label="Release tags">
        <ScrollArea.Content>
          <For each={tags}>{(tag) => <Text as="p">{tag}</Text>}</For>
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" />
    </ScrollArea.Root>
  );
}

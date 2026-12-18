import "@culmen/css/scroll-area.css";
import { describeScrollArea, scrollAreaFixture } from "@culmen/conformance/scroll-area";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { ScrollArea } from "./scroll-area.tsx";

describeScrollArea((props, container) => {
  const dispose = render(
    () => (
      <ScrollArea.Root {...props}>
        <ScrollArea.Viewport aria-label={scrollAreaFixture.label} role="region">
          <ScrollArea.Content>
            <For each={scrollAreaFixture.items}>{(item) => <p>{item}</p>}</For>
          </ScrollArea.Content>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar orientation="vertical" />
        <ScrollArea.Scrollbar orientation="horizontal" />
      </ScrollArea.Root>
    ),
    container,
  );
  flush();
  return dispose;
});

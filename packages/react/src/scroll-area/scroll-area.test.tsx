import "@culmen/css/scroll-area.css";
import { describeScrollArea, scrollAreaFixture } from "@culmen/conformance/scroll-area";
import { mount } from "../story-support/mount.tsx";
import { ScrollArea } from "./index.ts";

describeScrollArea(({ class: className, ...props }, container) =>
  mount(
    <ScrollArea.Root {...props} className={className}>
      <ScrollArea.Viewport aria-label={scrollAreaFixture.label} role="region">
        <ScrollArea.Content>
          {scrollAreaFixture.items.map((item) => (
            <p key={item}>{item}</p>
          ))}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" />
      <ScrollArea.Scrollbar orientation="horizontal" />
    </ScrollArea.Root>,
    container,
  ),
);

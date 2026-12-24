"use client";

import "@culmen/css/scroll-area.css";
import "@culmen/css/text.css";
import { Text } from "../text/index.ts";
import { ScrollArea } from "./index.ts";

const tags = Array.from({ length: 40 }, (_, index) => `v1.2.${40 - index}`);

export function Example() {
  return (
    <ScrollArea.Root style={{ blockSize: "14rem" }}>
      <ScrollArea.Viewport role="region" aria-label="Release tags">
        <ScrollArea.Content>
          {tags.map((tag) => (
            <Text key={tag} as="p">
              {tag}
            </Text>
          ))}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" />
    </ScrollArea.Root>
  );
}

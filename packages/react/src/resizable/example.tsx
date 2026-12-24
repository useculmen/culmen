"use client";

import "@culmen/css/resizable.css";
import "@culmen/css/text.css";
import { Text } from "../text/index.ts";
import { Resizable } from "./index.ts";

export function Example() {
  return (
    <Resizable.Root>
      <Resizable.Panel defaultSize={35} minSize={20} collapsible>
        <Text>Files</Text>
      </Resizable.Panel>
      <Resizable.Handle aria-label="Resize files" />
      <Resizable.Panel>
        <Text>Editor</Text>
      </Resizable.Panel>
    </Resizable.Root>
  );
}

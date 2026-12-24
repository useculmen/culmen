import "@culmen/css/resizable.css";
import { describeResizable, resizableFixture } from "@culmen/conformance/resizable";
import { mount } from "../story-support/mount.tsx";
import { Resizable } from "./index.ts";

const [files, code] = resizableFixture.panels;

describeResizable(({ class: className, collapsible = false, ...props }, container) =>
  mount(
    <Resizable.Root {...props} className={className}>
      <Resizable.Panel
        id={files.id}
        defaultSize={files.size}
        minSize={files.min}
        collapsible={collapsible}
      >
        {files.label}
      </Resizable.Panel>
      <Resizable.Handle />
      <Resizable.Panel id={code.id}>{code.label}</Resizable.Panel>
    </Resizable.Root>,
    container,
  ),
);

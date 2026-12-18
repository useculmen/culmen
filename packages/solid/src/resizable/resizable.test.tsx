import "@culmen/css/resizable.css";
import { describeResizable, resizableFixture } from "@culmen/conformance/resizable";
import { render } from "@solidjs/web";
import { flush, omit } from "solid-js";
import { Resizable } from "./resizable.tsx";

describeResizable((props, container) => {
  const rest = omit(props, "collapsible");
  const [files, code] = resizableFixture.panels;
  const dispose = render(
    () => (
      <Resizable.Root {...rest}>
        <Resizable.Panel
          id={files.id}
          defaultSize={files.size}
          minSize={files.min}
          collapsible={props.collapsible ?? false}
        >
          {files.label}
        </Resizable.Panel>
        <Resizable.Handle />
        <Resizable.Panel id={code.id}>{code.label}</Resizable.Panel>
      </Resizable.Root>
    ),
    container,
  );
  flush();
  return dispose;
});

import "@culmen/css/collapsible.css";
import { collapsibleFixture, describeCollapsible } from "@culmen/conformance/collapsible";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Collapsible } from "./collapsible.tsx";

describeCollapsible((props, container) => {
  const dispose = render(
    () => (
      <Collapsible.Root {...props}>
        <Collapsible.Trigger>{collapsibleFixture.trigger}</Collapsible.Trigger>
        <Collapsible.Panel>{collapsibleFixture.panel}</Collapsible.Panel>
      </Collapsible.Root>
    ),
    container,
  );
  flush();
  return dispose;
});

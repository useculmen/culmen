import "@culmen/css/collapsible.css";
import { collapsibleFixture, describeCollapsible } from "@culmen/conformance/collapsible";
import { mount } from "../story-support/mount.tsx";
import { Collapsible } from "./index.ts";

describeCollapsible(({ class: className, ...props }, container) =>
  mount(
    <Collapsible.Root {...props} className={className}>
      <Collapsible.Trigger>{collapsibleFixture.trigger}</Collapsible.Trigger>
      <Collapsible.Panel>{collapsibleFixture.panel}</Collapsible.Panel>
    </Collapsible.Root>,
    container,
  ),
);

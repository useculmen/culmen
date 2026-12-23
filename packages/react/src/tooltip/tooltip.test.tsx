import "@culmen/css/button.css";
import "@culmen/css/tooltip.css";
import { describeTooltip } from "@culmen/conformance/tooltip";
import { mount } from "../story-support/mount.tsx";
import { Tooltip } from "./index.ts";

describeTooltip(({ defaultOpen = false, class: className, ...props }, container) =>
  mount(
    <Tooltip.Root defaultOpen={defaultOpen}>
      <Tooltip.Trigger variant="outline">Save</Tooltip.Trigger>
      <Tooltip.Content {...props} className={className} />
    </Tooltip.Root>,
    container,
  ),
);

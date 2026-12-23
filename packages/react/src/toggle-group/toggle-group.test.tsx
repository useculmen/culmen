import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import { describeToggleGroup, toggleGroupFixture } from "@culmen/conformance/toggle-group";
import { mount } from "../story-support/mount.tsx";
import { Toggle } from "../toggle/toggle.tsx";
import { ToggleGroup } from "./toggle-group.tsx";

describeToggleGroup(({ class: className, ...props }, container) =>
  mount(
    <ToggleGroup {...props} className={className} aria-label={toggleGroupFixture.label}>
      {toggleGroupFixture.toggles.map((toggle) => (
        <Toggle
          key={toggle.value}
          variant="outline"
          value={toggle.value}
          disabled={"disabled" in toggle}
        >
          {toggle.label}
        </Toggle>
      ))}
    </ToggleGroup>,
    container,
  ),
);

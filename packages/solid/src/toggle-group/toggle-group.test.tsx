import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import { describeToggleGroup, toggleGroupFixture } from "@culmen/conformance/toggle-group";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { Toggle } from "../toggle/toggle.tsx";
import { ToggleGroup } from "./toggle-group.tsx";

describeToggleGroup((props, container) => {
  const dispose = render(
    () => (
      <ToggleGroup {...props} aria-label={toggleGroupFixture.label}>
        <For each={toggleGroupFixture.toggles}>
          {(toggle) => (
            <Toggle variant="outline" value={toggle.value} disabled={"disabled" in toggle}>
              {toggle.label}
            </Toggle>
          )}
        </For>
      </ToggleGroup>
    ),
    container,
  );
  flush();
  return dispose;
});

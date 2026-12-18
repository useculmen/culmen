import "@culmen/css/button.css";
import "@culmen/css/button-group.css";
import { buttonGroupFixture, describeButtonGroup } from "@culmen/conformance/button-group";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { Button } from "../button/button.tsx";
import { ButtonGroup } from "./button-group.tsx";

describeButtonGroup((props, container) => {
  const dispose = render(
    () => (
      <ButtonGroup {...props} aria-label={buttonGroupFixture.label}>
        <For each={buttonGroupFixture.buttons}>
          {(label) => <Button variant="outline">{label}</Button>}
        </For>
      </ButtonGroup>
    ),
    container,
  );
  flush();
  return dispose;
});

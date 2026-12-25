import "@culmen/css/action-group.css";
import { actionGroupFixture, describeActionGroup } from "@culmen/conformance/action-group";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { ActionGroup } from "./action-group.tsx";

describeActionGroup((props, container) => {
  const dispose = render(() => <ActionGroup actions={actionGroupFixture} {...props} />, container);
  flush();
  return dispose;
});

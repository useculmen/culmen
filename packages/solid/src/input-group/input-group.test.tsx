import "@culmen/css/field.css";
import "@culmen/css/input-group.css";
import { describeInputGroup } from "@culmen/conformance/input-group";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { InputGroup } from "./input-group.tsx";

describeInputGroup((props, container) => {
  const dispose = render(() => <InputGroup {...props} />, container);
  flush();
  return dispose;
});

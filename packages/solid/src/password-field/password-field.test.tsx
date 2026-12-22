import "@culmen/css/field.css";
import "@culmen/css/password-field.css";
import { describePasswordField } from "@culmen/conformance/password-field";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { PasswordField } from "./password-field.tsx";

describePasswordField((props, container) => {
  const dispose = render(() => <PasswordField {...props} />, container);
  flush();
  return dispose;
});

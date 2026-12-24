import "@culmen/css/button-link.css";
import { describeButtonLink } from "@culmen/conformance/button-link";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { ButtonLink } from "./button-link.tsx";

describeButtonLink((props, container) => {
  const dispose = render(() => <ButtonLink {...props} />, container);
  flush();
  return dispose;
});

import "@culmen/css/spinner.css";
import { describeSpinner } from "@culmen/conformance/spinner";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Spinner } from "./spinner.tsx";

describeSpinner((props, container) => {
  const dispose = render(() => <Spinner {...props} />, container);
  flush();
  return dispose;
});

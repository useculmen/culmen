import "@culmen/css/json-view.css";
import { describeJsonView } from "@culmen/conformance/json-view";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { JsonView } from "./json-view.tsx";

describeJsonView((props, container) => {
  const dispose = render(() => <JsonView {...props} />, container);
  flush();
  return dispose;
});

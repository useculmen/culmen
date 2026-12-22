import "@culmen/css/field.css";
import "@culmen/css/select.css";
import { describeSelect, selectItems } from "@culmen/conformance/select";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Select } from "./select.tsx";

describeSelect((props, container) => {
  const dispose = render(() => <Select<boolean> items={selectItems} {...props} />, container);
  flush();
  return dispose;
});

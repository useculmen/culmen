import "@culmen/css/field.css";
import "@culmen/css/combobox.css";
import { comboboxItems, describeCombobox } from "@culmen/conformance/combobox";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Combobox } from "./combobox.tsx";

describeCombobox((props, container) => {
  const dispose = render(() => <Combobox {...props} items={comboboxItems} />, container);
  flush();
  return dispose;
});

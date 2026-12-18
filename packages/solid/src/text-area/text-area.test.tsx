import "@culmen/css/field.css";
import "@culmen/css/text-area.css";
import { describeTextArea } from "@culmen/conformance/text-area";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { TextArea } from "./text-area.tsx";

describeTextArea((props, container) => {
  const dispose = render(() => <TextArea {...props} />, container);
  flush();
  return dispose;
});

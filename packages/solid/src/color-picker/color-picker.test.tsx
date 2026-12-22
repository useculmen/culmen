import "@culmen/css/color-picker.css";
import { describeColorPicker } from "@culmen/conformance/color-picker";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { ColorPicker } from "./color-picker.tsx";

describeColorPicker((props, container) => {
  const dispose = render(() => <ColorPicker {...props} />, container);
  flush();
  return dispose;
});

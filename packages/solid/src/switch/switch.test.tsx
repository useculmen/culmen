import "@culmen/css/switch.css";
import { describeSwitch } from "@culmen/conformance/switch";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Switch } from "./switch.tsx";

describeSwitch((props, container) => {
  const dispose = render(() => <Switch {...props} />, container);
  flush();
  return dispose;
});

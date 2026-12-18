import "@culmen/css/plan.css";
import { describePlan } from "@culmen/conformance/plan";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Plan } from "./plan.tsx";

describePlan((props, container) => {
  const dispose = render(() => <Plan {...props} />, container);
  flush();
  return dispose;
});

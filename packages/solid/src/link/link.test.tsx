import "@culmen/css/link.css";
import { describeLink } from "@culmen/conformance/link";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Link } from "./link.tsx";

describeLink((props, container) => {
  const dispose = render(() => <Link {...props} />, container);
  flush();
  return dispose;
});

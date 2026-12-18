import "@culmen/css/badge.css";
import { describeBadge } from "@culmen/conformance/badge";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Badge } from "./badge.tsx";

describeBadge((props, container) => {
  const dispose = render(() => <Badge {...props} />, container);
  flush();
  return dispose;
});

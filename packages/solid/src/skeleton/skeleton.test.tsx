import "@culmen/css/skeleton.css";
import { describeSkeleton } from "@culmen/conformance/skeleton";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Skeleton } from "./skeleton.tsx";

describeSkeleton((props, container) => {
  const dispose = render(() => <Skeleton {...props} />, container);
  flush();
  return dispose;
});

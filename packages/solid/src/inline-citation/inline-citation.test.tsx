import "@culmen/css/inline-citation.css";
import { describeInlineCitation } from "@culmen/conformance/inline-citation";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { InlineCitation } from "./inline-citation.tsx";

describeInlineCitation(({ href, ...props }, container) => {
  const dispose = render(
    () => <InlineCitation href={href as `#${string}`} {...props} />,
    container,
  );
  flush();
  return dispose;
});

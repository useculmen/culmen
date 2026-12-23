import "@culmen/css/link-preview.css";
import { describeLinkPreview } from "@culmen/conformance/link-preview";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { LinkPreview } from "./link-preview.tsx";

describeLinkPreview((props, container) => {
  const dispose = render(() => <LinkPreview {...props} />, container);
  flush();
  return dispose;
});

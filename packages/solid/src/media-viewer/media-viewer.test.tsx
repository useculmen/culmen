import "@culmen/css/media-viewer.css";
import { describeMediaViewer } from "@culmen/conformance/media-viewer";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { MediaViewer } from "./media-viewer.tsx";

describeMediaViewer((props, container) => {
  const dispose = render(() => <MediaViewer {...props} />, container);
  flush();
  return dispose;
});

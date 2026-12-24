import "@culmen/css/file-viewer.css";
import { describeFileViewer } from "@culmen/conformance/file-viewer";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { FileViewer } from "./file-viewer.tsx";

describeFileViewer((props, container) => {
  const dispose = render(() => <FileViewer {...props} />, container);
  flush();
  return dispose;
});

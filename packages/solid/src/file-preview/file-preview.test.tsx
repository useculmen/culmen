import "@culmen/css/file-preview.css";
import { describeFilePreview } from "@culmen/conformance/file-preview";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { FilePreview } from "./file-preview.tsx";

describeFilePreview((props, container) => {
  const dispose = render(() => <FilePreview fileName="lease.pdf" {...props} />, container);
  flush();
  return dispose;
});

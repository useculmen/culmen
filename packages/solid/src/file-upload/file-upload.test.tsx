import "@culmen/css/field.css";
import "@culmen/css/file-upload.css";
import { describeFileUpload } from "@culmen/conformance/file-upload";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { FileUpload } from "./file-upload.tsx";

describeFileUpload((props, container) => {
  const dispose = render(() => <FileUpload {...props} />, container);
  flush();
  return dispose;
});

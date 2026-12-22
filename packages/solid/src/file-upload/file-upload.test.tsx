import "@culmen/css/field.css";
import "@culmen/css/file-upload.css";
import { describeFileUpload } from "@culmen/conformance/file-upload";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { FileIconProvider } from "../file-icon/file-icon.tsx";
import { FileUpload } from "./file-upload.tsx";

describeFileUpload((props, container) => {
  const dispose = render(
    () => (
      <FileIconProvider sprite="">
        <FileUpload {...props} />
      </FileIconProvider>
    ),
    container,
  );
  flush();
  return dispose;
});

import "@culmen/css/file-preview.css";
import { describeFilePreview } from "@culmen/conformance/file-preview";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { FileIconProvider } from "../file-icon/file-icon.tsx";
import { FilePreview } from "./file-preview.tsx";

describeFilePreview((props, container) => {
  const dispose = render(
    () => (
      <FileIconProvider sprite="">
        <FilePreview name="lease.pdf" {...props} />
      </FileIconProvider>
    ),
    container,
  );
  flush();
  return dispose;
});

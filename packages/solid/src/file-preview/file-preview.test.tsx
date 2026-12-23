import "@culmen/css/file-preview.css";
import { describeFilePreview } from "@culmen/conformance/file-preview";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { IconProvider } from "../icon/icon.tsx";
import { FilePreview } from "./file-preview.tsx";

describeFilePreview((props, container) => {
  const dispose = render(
    () => (
      <IconProvider sprite="">
        <FilePreview name="lease.pdf" {...props} />
      </IconProvider>
    ),
    container,
  );
  flush();
  return dispose;
});

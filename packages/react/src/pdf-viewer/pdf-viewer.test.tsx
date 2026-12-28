import "@culmen/css/pdf-viewer.css";
import { describePdfViewer, type PdfViewerContract } from "@culmen/conformance/pdf-viewer";
import { StrictMode } from "react";
import { mount, mountWith } from "../story-support/mount.tsx";
import { PdfViewer } from "./pdf-viewer.tsx";

const view = ({ class: className, ...props }: PdfViewerContract) => (
  <StrictMode>
    <PdfViewer {...props} className={className} />
  </StrictMode>
);

describePdfViewer(
  (props, container) => mount(view(props), container),
  (first, container) => {
    let props = first;
    const { dispose, set } = mountWith(first, view, container);
    return {
      dispose,
      update: (next) => {
        props = { ...props, ...next };
        set(props);
      },
    };
  },
);

import "@culmen/css/pdf-viewer.css";
import { describePdfViewer } from "@culmen/conformance/pdf-viewer";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { PdfViewer } from "./pdf-viewer.tsx";

describePdfViewer(
  (props, container) => {
    const dispose = render(() => <PdfViewer {...props} />, container);
    flush();
    return dispose;
  },
  (first, container) => {
    const [props, setProps] = createSignal(first);
    const dispose = render(() => <PdfViewer {...props()} />, container);
    flush();
    return {
      dispose,
      update: (next) => {
        setProps((before) => ({ ...before, ...next }));
        flush();
      },
    };
  },
);

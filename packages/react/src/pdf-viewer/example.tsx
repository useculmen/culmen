"use client";

import "@culmen/css/pdf-viewer.css";
import { PdfViewer } from "./index.ts";

const loadLibrary = async () => {
  const library = await import("pdfjs-dist/legacy/build/pdf.mjs");
  library.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url,
  ).href;
  return library;
};

export function Example() {
  return (
    <PdfViewer
      fileName="agreement.pdf"
      src="/agreement.pdf"
      library={loadLibrary}
      marks={[{ id: "credit", page: 2, quote: "a credit of 10 percent of the monthly fee" }]}
      defaultMark="credit"
    />
  );
}

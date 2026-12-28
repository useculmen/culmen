import type { PdfTextItem } from "./text.ts";

export interface PdfViewport {
  width: number;
  height: number;
  convertToViewportPoint(x: number, y: number): number[];
}

export interface PdfTextContent {
  items: PdfTextItem[];
}

export interface PdfPage {
  userUnit: number;
  getViewport(options: { scale: number }): PdfViewport;
  getTextContent(): Promise<PdfTextContent>;
  getAnnotations(): Promise<PdfAnnotation[]>;
  render(options: never): {
    promise: Promise<void>;
    cancel: () => void;
  };
  cleanup(): boolean;
}

export interface PdfAnnotation {
  subtype?: string;
  rect: [number, number, number, number];
  url?: string;
  dest?: string | unknown[] | null;
  overlaidText?: string;
}

export interface PdfDocument {
  numPages: number;
  getPage(page: number): Promise<PdfPage>;
  getDestination(name: string): Promise<unknown[] | null>;
  getPageIndex(reference: never): Promise<number>;
}

export interface PdfTextLayer {
  textDivs: HTMLElement[];
  render(): Promise<unknown>;
}

export interface PdfWorker {
  destroyed: boolean;
}

export interface PdfLibrary {
  getDocument(request: never): { promise: Promise<PdfDocument>; destroy(): Promise<void> };
  GlobalWorkerOptions: { workerPort: Worker | null };
  PDFWorker: { create(options: { port: Worker | undefined }): PdfWorker };
  TextLayer: new (options: never) => PdfTextLayer;
}

export type PdfLoader = () => Promise<PdfLibrary>;

const workers = new WeakMap<PdfLibrary["PDFWorker"], PdfWorker>();

const workerOf = ({ PDFWorker, GlobalWorkerOptions }: PdfLibrary) => {
  const kept = workers.get(PDFWorker);
  if (kept && !kept.destroyed) return kept;
  const worker = PDFWorker.create({ port: GlobalWorkerOptions.workerPort ?? undefined });
  workers.set(PDFWorker, worker);
  return worker;
};

const folder = (assets: string, name: string) =>
  new URL(name, new URL(assets.replace(/\/?$/, "/"), document.baseURI)).href;

export const openPdf = (
  library: PdfLibrary,
  file: { url: string } | { data: ArrayBuffer },
  assets: string | undefined,
) => {
  const task = library.getDocument({
    ...file,
    worker: workerOf(library),
    ...(assets !== undefined && {
      cMapUrl: folder(assets, "cmaps/"),
      iccUrl: folder(assets, "iccs/"),
      standardFontDataUrl: folder(assets, "standard_fonts/"),
      wasmUrl: folder(assets, "wasm/"),
    }),
  } as never);
  return { document: task.promise, close: () => void task.destroy() };
};

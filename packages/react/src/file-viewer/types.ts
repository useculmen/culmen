import type { ComponentPropsWithRef } from "react";
import type { PdfViewerProps } from "../pdf-viewer/types.ts";

export type FilePdf = Pick<
  PdfViewerProps,
  "library" | "assets" | "marks" | "mark" | "onMarkChange"
>;

export interface FileViewerProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  fileName: string;
  mediaType?: string | undefined;
  text?: string | undefined;
  src?: string | Blob | undefined;
  alt?: string | undefined;
  view?: "preview" | "source" | (string & {}) | null | undefined;
  streaming?: boolean | undefined;
  domains?: readonly string[] | undefined;
  pdf?: FilePdf | undefined;
}

import type { ChangeDetails } from "@culmen/core";
import type { PdfLoader, PdfMark } from "@culmen/core/engines/pdf";
import type { ComponentPropsWithRef, ReactNode } from "react";

export type { PdfLibrary, PdfLoader, PdfMark } from "@culmen/core/engines/pdf";

export interface PdfViewerProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  fileName: string;
  src: string | Blob | undefined;
  library: PdfLoader;
  assets?: string | undefined;
  page?: number | undefined;
  defaultPage?: number | undefined;
  onPageChange?:
    | ((page: number, details: ChangeDetails<"scroll" | "input-change">) => void)
    | undefined;
  marks?: readonly PdfMark[] | undefined;
  mark?: string | null | undefined;
  defaultMark?: string | null | undefined;
  onMarkChange?: ((mark: string | null, details: ChangeDetails<"scroll">) => void) | undefined;
  actions?: ReactNode;
}

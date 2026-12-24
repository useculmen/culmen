import type { ComponentPropsWithRef } from "react";

export interface FileViewerProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  name: string;
  mediaType?: string | undefined;
  text?: string | undefined;
  src?: string | Blob | undefined;
  alt?: string | undefined;
  view?: "preview" | "source" | (string & {}) | null | undefined;
  streaming?: boolean | undefined;
  domains?: readonly string[] | undefined;
}

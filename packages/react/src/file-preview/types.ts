import type { ComponentProps } from "react";
import type { Classed } from "../classes.ts";

export type FilePreviewProps = Classed<Omit<ComponentProps<"span">, "children" | "aria-hidden">> & {
  fileName: string;
  src?: string | Blob | undefined;
};

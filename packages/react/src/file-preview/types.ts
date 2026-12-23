import type { ComponentProps } from "react";
import type { Classed } from "../classes.ts";

export type FilePreviewProps = Classed<Omit<ComponentProps<"span">, "children" | "aria-hidden">> & {
  name: string;
  src?: string | Blob | undefined;
};

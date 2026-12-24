import type { ChangeDetails } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface LinkPreviewProps extends Omit<ComponentPropsWithRef<"div">, "children" | "title"> {
  href: string;
  title: string;
  description?: string | undefined;
  site?: string | undefined;
  image?: string | undefined;
  target?: string | undefined;
  rel?: string | undefined;
  onRemove?: ((details: ChangeDetails<"remove-press">) => void) | undefined;
}

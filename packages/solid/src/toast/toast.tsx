import { merge, omit, type ComponentProps } from "solid-js";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/toast";
import {
  Toast as ToastPart,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/solid/toast";
import { useLocale } from "../locale/locale.tsx";

export { createToaster, toast } from "@ui-sdk/solid/toast";
export type { Toaster as ToastQueue, ToastOptions, ToastType } from "@ui-sdk/solid/toast";

type ToastSpecProps = SpecProps<typeof spec>;

export type ToasterSide = NonNullable<ToastSpecProps["side"]>;
export type ToasterAlign = NonNullable<ToastSpecProps["align"]>;

export interface ToasterProps
  extends
    Pick<ToastSpecProps, "side" | "align">,
    Omit<ComponentProps<typeof ToastRegion>, "class" | "render" | "children" | "side" | "align"> {
  class?: string;
  closeLabel?: string;
}

export function Toaster(props: ToasterProps) {
  const { t } = useLocale();
  const merged = merge({ side: "bottom", align: "end" } as const, props);
  const rest = omit(merged, "class", "closeLabel");
  return (
    <ToastRegion {...rest} class={["culmen-toast-region", merged.class]}>
      {() => (
        <ToastPart class="culmen-toast">
          <div class="culmen-toast__content">
            <ToastTitle class="culmen-toast__title" />
            <ToastDescription class="culmen-toast__description" />
          </div>
          <ToastAction class="culmen-button" data-variant="outline" data-size="sm" />
          <ToastClose
            class="culmen-button"
            data-variant="ghost"
            data-size="sm"
            aria-label={merged.closeLabel ?? t("toast.close")}
          >
            ✕
          </ToastClose>
        </ToastPart>
      )}
    </ToastRegion>
  );
}

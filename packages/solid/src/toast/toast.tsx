import { merge, omit, onSettled, type ComponentProps } from "solid-js";
import {
  toastMessages,
  toastIcons,
  listenForUndo,
  pressToastAction,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/toast";
import {
  Toast as ToastPart,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  createToaster as createQueue,
} from "@ui-sdk/solid/toast";
import { closeIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";

export { undoAction } from "@culmen/core";
export type { Toaster as ToastQueue, ToastOptions, ToastType } from "@ui-sdk/solid/toast";

type ToastSpecProps = SpecProps<typeof spec>;

export const createToaster: typeof createQueue = <Content,>(
  options?: Parameters<typeof createQueue>[0],
) => {
  const timed = options?.duration ?? 5000;
  const queue = createQueue<Content>({ ...options, duration: Number.NaN });
  const defaulted = new Set<string>();
  queue.subscribe(() => {
    for (const { id, type, action, duration } of queue.toasts()) {
      const stays = type === "error" || action !== undefined;
      if (Number.isNaN(duration) || (stays && duration === timed && defaulted.has(id))) {
        if (stays) defaulted.delete(id);
        else defaulted.add(id);
        queue.update(id, { duration: stays ? Infinity : timed });
      }
    }
  });
  return queue;
};

export const toast = createToaster();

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
  const { t } = useMessages(toastMessages);
  const merged = merge({ side: "bottom", align: "end" } as const, props);
  const rest = omit(merged, "class", "closeLabel", "toaster");
  const closeLabel = () => merged.closeLabel ?? t("toast.close");
  onSettled(() => listenForUndo(() => merged.toaster ?? toast));
  return (
    <ToastRegion
      {...rest}
      toaster={merged.toaster ?? toast}
      class={["culmen-toast-region", merged.class]}
    >
      {(shown) => (
        <ToastPart class="culmen-toast">
          <Icon class="culmen-toast__icon" icon={toastIcons[shown.type]} decorative />
          <div class="culmen-toast__content">
            <ToastTitle class="culmen-toast__title" />
            <ToastDescription class="culmen-toast__description" />
          </div>
          <ToastAction
            class="culmen-button"
            data-variant="outline"
            data-size="sm"
            {...(shown.action && {
              onAction: pressToastAction(() => merged.toaster ?? toast, shown.id),
            })}
          />
          <ToastClose
            aria-label={closeLabel()}
            render={(attributes) => (
              <IconButton {...attributes} icon={closeIcon} size="sm" aria-label={closeLabel()} />
            )}
          />
        </ToastPart>
      )}
    </ToastRegion>
  );
}

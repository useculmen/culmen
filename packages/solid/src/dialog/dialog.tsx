import { merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import { dialogMessages, type SpecProps } from "@culmen/core";
import { withButtonLook, type ButtonLookProps } from "../button/button-look.tsx";
import type spec from "@culmen/core/specs/dialog";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import {
  Dialog as DialogRoot,
  DialogClose as DialogClosePart,
  DialogContent as DialogContentPart,
  DialogDescription as DialogDescriptionPart,
  DialogTitle as DialogTitlePart,
  DialogTrigger as DialogTriggerPart,
} from "@ui-sdk/solid/dialog";

type DialogSpecProps = SpecProps<typeof spec>;

export type DialogSize = NonNullable<DialogSpecProps["size"]>;

export type DialogRootProps = ComponentProps<typeof DialogRoot>;

export interface DialogContentProps
  extends DialogSpecProps, Omit<ComponentProps<typeof DialogContentPart>, "class" | "render"> {
  class?: string;
  closeLabel?: string;
}

export type DialogTriggerProps = ButtonLookProps<ComponentProps<typeof DialogTriggerPart>>;

export type DialogCloseProps = ButtonLookProps<ComponentProps<typeof DialogClosePart>>;

export interface DialogTextProps {
  class?: string;
  children: ComponentProps<typeof DialogTitlePart>["children"];
}

export interface DialogActionsProps extends JSX.HTMLAttributes<HTMLDivElement> {
  class?: string;
}

const Trigger: (props: DialogTriggerProps) => JSX.Element = withButtonLook(DialogTriggerPart);

const Close: (props: DialogCloseProps) => JSX.Element = withButtonLook(DialogClosePart);

function Content(props: DialogContentProps) {
  const { t } = useMessages(dialogMessages);
  const merged = merge({ size: "md" } as const, props);
  const rest = omit(merged, "size", "class", "closeLabel", "children");
  const closeLabel = () => merged.closeLabel ?? t("dialog.close");
  return (
    <DialogContentPart {...rest} class={["culmen-dialog", merged.class]} data-size={merged.size}>
      {merged.children}
      <DialogClosePart
        aria-label={closeLabel()}
        render={(attributes) => (
          <IconButton
            {...attributes}
            class="culmen-dialog__dismiss"
            icon="close"
            size="sm"
            aria-label={closeLabel()}
          />
        )}
      />
    </DialogContentPart>
  );
}

function Title(props: DialogTextProps) {
  return (
    <DialogTitlePart class={["culmen-dialog__title", props.class]}>
      {props.children}
    </DialogTitlePart>
  );
}

function Description(props: DialogTextProps) {
  return (
    <DialogDescriptionPart class={["culmen-dialog__description", props.class]}>
      {props.children}
    </DialogDescriptionPart>
  );
}

function Actions(props: DialogActionsProps) {
  const rest = omit(props, "class");
  return <div {...rest} class={["culmen-dialog__actions", props.class]} />;
}

export const Dialog = {
  Root: DialogRoot,
  Trigger,
  Content,
  Title,
  Description,
  Actions,
  Close,
};

import {
  createContext,
  createSignal,
  merge,
  omit,
  onSettled,
  useContext,
  type ComponentProps,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import { dialogMessages, type SpecProps } from "@culmen/core";
import { ignoreEarlierEnter } from "@culmen/core/controls";
import { closeIcon } from "@culmen/icons";
import { withButtonLook, type ButtonLookProps } from "../button/button-look.tsx";
import type spec from "@culmen/core/specs/dialog";
import { attributeChanges, callHandler } from "../change.ts";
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
import { ScrollBody, type ScrollBodyProps } from "../scroll-body.tsx";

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

type DialogTitleProps = ComponentProps<typeof DialogTitlePart>;

export interface DialogTextProps extends Omit<DialogTitleProps, "class" | "render" | "children"> {
  class?: string;
  children: DialogTitleProps["children"];
}

export type DialogBodyProps = ScrollBodyProps;

export interface DialogActionsProps extends JSX.HTMLAttributes<HTMLDivElement> {
  class?: string;
}

const Trigger: (props: DialogTriggerProps) => JSX.Element = withButtonLook(DialogTriggerPart);

const Close: (props: DialogCloseProps) => JSX.Element = withButtonLook(DialogClosePart);

const Changed = createContext<(changed: boolean) => void>(() => {});

function Root(props: DialogRootProps) {
  const [changed, setChanged] = createSignal(false);
  const rest = merge(attributeChanges(props, "onOpenChange"), {
    get closeOnOutsidePress() {
      return props.closeOnOutsidePress ?? (changed() ? false : undefined);
    },
  }) as DialogRootProps;
  return (
    <Changed value={setChanged}>
      <DialogRoot {...rest} />
    </Changed>
  );
}

function StartUnchanged() {
  const setChanged = useContext(Changed);
  onSettled(() => {
    setChanged(false);
  });
  return null;
}

function Content(props: DialogContentProps) {
  const setChanged = useContext(Changed);
  const { t } = useMessages(dialogMessages);
  const merged = merge({ size: "md" } as const, props);
  const rest = omit(merged, "size", "class", "closeLabel", "children", "onInput");
  const closeLabel = () => merged.closeLabel ?? t("dialog.close");
  return (
    <DialogContentPart
      {...rest}
      ref={[ignoreEarlierEnter, props.ref]}
      class={["culmen-dialog", merged.class]}
      data-size={merged.size}
      onInput={(event: InputEvent) => {
        callHandler(merged.onInput, event);
        if ((event.target as Element).closest(".culmen-dialog") === event.currentTarget)
          setChanged(true);
      }}
    >
      <StartUnchanged />
      {merged.children}
      <DialogClosePart
        aria-label={closeLabel()}
        render={(attributes) => (
          <IconButton
            {...attributes}
            class="culmen-dialog__dismiss"
            icon={closeIcon}
            size="sm"
            aria-label={closeLabel()}
          />
        )}
      />
    </DialogContentPart>
  );
}

function Title(props: DialogTextProps) {
  const rest = omit(props, "class");
  return <DialogTitlePart {...rest} class={["culmen-dialog__title", props.class]} />;
}

function Description(props: DialogTextProps) {
  const rest = omit(props, "class");
  return <DialogDescriptionPart {...rest} class={["culmen-dialog__description", props.class]} />;
}

function Body(props: DialogBodyProps) {
  return <ScrollBody {...props} part="culmen-dialog__body" />;
}

function Actions(props: DialogActionsProps) {
  const rest = omit(props, "class");
  return <div {...rest} class={["culmen-dialog__actions", props.class]} />;
}

export const Dialog = {
  Root,
  Trigger,
  Content,
  Title,
  Description,
  Body,
  Actions,
  Close,
};

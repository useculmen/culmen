import "@culmen/css/button.css";
import "@culmen/css/dialog.css";
import { describeDialog } from "@culmen/conformance/dialog";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Dialog } from "./dialog.tsx";

describeDialog((props, container) => {
  const dispose = render(
    () => (
      <Dialog.Root defaultOpen={props.defaultOpen ?? false}>
        <Dialog.Trigger>Open</Dialog.Trigger>
        <Dialog.Content size={props.size ?? "md"} class={props.class ?? ""}>
          <Dialog.Title>{props.title}</Dialog.Title>
          <Dialog.Description>{props.description}</Dialog.Description>
          <Dialog.Actions>
            <Dialog.Close variant="outline">Close</Dialog.Close>
          </Dialog.Actions>
        </Dialog.Content>
      </Dialog.Root>
    ),
    container,
  );
  flush();
  return dispose;
});

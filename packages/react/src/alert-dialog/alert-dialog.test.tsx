import "@culmen/css/button.css";
import "@culmen/css/alert-dialog.css";
import { describeAlertDialog } from "@culmen/conformance/alert-dialog";
import { mount } from "../story-support/mount.tsx";
import { AlertDialog } from "./index.ts";

const own = (id: string | undefined) => (id === undefined ? {} : { id });

describeAlertDialog((props, container) =>
  mount(
    <AlertDialog.Root defaultOpen={props.defaultOpen ?? false}>
      <AlertDialog.Trigger>Delete project</AlertDialog.Trigger>
      <AlertDialog.Content className={props.class}>
        <AlertDialog.Title {...own(props.titleId)} data-testid="title">
          {props.title}
        </AlertDialog.Title>
        <AlertDialog.Description {...own(props.descriptionId)}>
          {props.description}
        </AlertDialog.Description>
        {props.text && <AlertDialog.Body>{props.text}</AlertDialog.Body>}
        <AlertDialog.Actions>
          <AlertDialog.Close variant="outline">Cancel</AlertDialog.Close>
          <AlertDialog.Close>Delete</AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>,
    container,
  ),
);

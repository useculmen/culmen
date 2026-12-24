import "@culmen/css/alert-dialog.css";
import { createSignal } from "solid-js";
import { AlertDialog } from "./alert-dialog.tsx";

export function Example() {
  const [deleted, setDeleted] = createSignal(false);
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger variant="outline" disabled={deleted()}>
        Delete project
      </AlertDialog.Trigger>
      <AlertDialog.Content>
        <AlertDialog.Title>Delete this project?</AlertDialog.Title>
        <AlertDialog.Description>
          Its files and history are removed for everyone. This cannot be undone.
        </AlertDialog.Description>
        <AlertDialog.Actions>
          <AlertDialog.Close variant="outline">Cancel</AlertDialog.Close>
          <AlertDialog.Close danger onClick={() => setDeleted(true)}>
            Delete project
          </AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}

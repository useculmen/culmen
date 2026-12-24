import "@culmen/css/dialog.css";
import "@culmen/css/text-field.css";
import { createSignal } from "solid-js";
import { TextField } from "../text-field/text-field.tsx";
import { Dialog } from "./dialog.tsx";

export function Example() {
  const [name, setName] = createSignal("Atlas");
  const [draft, setDraft] = createSignal("Atlas");
  return (
    <Dialog.Root onOpenChange={(open) => open && setDraft(name())}>
      <Dialog.Trigger variant="outline">Rename {name()}</Dialog.Trigger>
      <Dialog.Content size="md">
        <Dialog.Title>Rename project</Dialog.Title>
        <Dialog.Description>Everyone on the team sees the new name.</Dialog.Description>
        <Dialog.Body>
          <TextField label="Name" value={draft()} onValueChange={setDraft} />
        </Dialog.Body>
        <Dialog.Actions>
          <Dialog.Close variant="outline">Cancel</Dialog.Close>
          <Dialog.Close onClick={() => setName(draft())}>Save</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.Root>
  );
}

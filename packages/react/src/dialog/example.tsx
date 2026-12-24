"use client";

import "@culmen/css/dialog.css";
import "@culmen/css/text-field.css";
import { useState } from "react";
import { TextField } from "../text-field/index.ts";
import { Dialog } from "./index.ts";

export function Example() {
  const [name, setName] = useState("Atlas");
  const [draft, setDraft] = useState("Atlas");
  return (
    <Dialog.Root onOpenChange={(open) => open && setDraft(name)}>
      <Dialog.Trigger variant="outline">Rename {name}</Dialog.Trigger>
      <Dialog.Content size="md">
        <Dialog.Title>Rename project</Dialog.Title>
        <Dialog.Description>Everyone on the team sees the new name.</Dialog.Description>
        <Dialog.Body>
          <TextField label="Name" value={draft} onValueChange={setDraft} />
        </Dialog.Body>
        <Dialog.Actions>
          <Dialog.Close variant="outline">Cancel</Dialog.Close>
          <Dialog.Close onClick={() => setName(draft)}>Save</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.Root>
  );
}

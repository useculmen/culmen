import "@culmen/css/menu.css";
import "@culmen/css/text.css";
import { deleteIcon, editIcon } from "@culmen/icons";
import { createSignal } from "solid-js";
import { Text } from "../text/text.tsx";
import { Menu } from "./menu.tsx";

export function Example() {
  const [last, setLast] = createSignal("nothing yet");
  return (
    <>
      <Menu.Root>
        <Menu.Trigger variant="outline">Actions</Menu.Trigger>
        <Menu.Content side="bottom" align="start">
          <Menu.Item value="rename" icon={editIcon} onSelect={() => setLast("Rename")}>
            Rename
          </Menu.Item>
          <Menu.Separator />
          <Menu.Item
            value="delete"
            icon={deleteIcon}
            destructive
            onSelect={() => setLast("Delete")}
          >
            Delete
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>
      <Text>You chose {last()}.</Text>
    </>
  );
}

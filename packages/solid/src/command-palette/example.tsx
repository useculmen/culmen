import "@culmen/css/command-palette.css";
import "@culmen/css/text.css";
import { folderIcon, homeIcon, paletteIcon } from "@culmen/icons";
import { createSignal } from "solid-js";
import { Text } from "../text/text.tsx";
import { CommandPalette } from "./command-palette.tsx";

export function Example() {
  const [last, setLast] = createSignal("nothing yet");
  return (
    <>
      <Text>Press Ctrl+K or ⌘K. You chose {last()}.</Text>
      <CommandPalette
        shortcut="mod+k"
        onAction={setLast}
        items={[
          {
            type: "group",
            label: "Navigation",
            items: [
              { value: "home", label: "Go home", icon: homeIcon, shortcut: "mod+h" },
              { value: "projects", label: "Open projects", icon: folderIcon, keywords: ["work"] },
            ],
          },
          {
            value: "theme",
            label: "Change theme",
            icon: paletteIcon,
            items: [
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ],
          },
        ]}
      />
    </>
  );
}

import "@culmen/css/shortcut-list.css";
import { ShortcutList } from "./shortcut-list.tsx";

export function Example() {
  return (
    <ShortcutList
      shortcuts={[
        { description: "Open the next issue", hint: "J" },
        { description: "Open the previous issue", hint: "K" },
        { description: "Search or run a command", hint: "Ctrl+K" },
      ]}
    />
  );
}

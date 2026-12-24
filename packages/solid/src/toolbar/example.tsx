import "@culmen/css/toolbar.css";
import { boldIcon, italicIcon } from "@culmen/icons";
import { createSignal } from "solid-js";
import { Icon } from "../icon/icon.tsx";
import { Toolbar } from "./toolbar.tsx";

export function Example() {
  const [bold, setBold] = createSignal(true);
  const [italic, setItalic] = createSignal(false);
  return (
    <Toolbar.Root aria-label="Formatting">
      <Toolbar.Group aria-label="Text style">
        <Toolbar.Button
          aria-label="Bold"
          aria-pressed={bold() ? "true" : "false"}
          onClick={() => setBold(!bold())}
        >
          <Icon icon={boldIcon} decorative />
        </Toolbar.Button>
        <Toolbar.Button
          aria-label="Italic"
          aria-pressed={italic() ? "true" : "false"}
          onClick={() => setItalic(!italic())}
        >
          <Icon icon={italicIcon} decorative />
        </Toolbar.Button>
      </Toolbar.Group>
      <Toolbar.Separator />
      <Toolbar.Link href="/help">Help</Toolbar.Link>
    </Toolbar.Root>
  );
}

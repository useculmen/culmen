import "@culmen/css/toolbar.css";
import { boldIcon, italicIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { Toolbar } from "./toolbar.tsx";

export function Example() {
  return (
    <Toolbar.Root aria-label="Formatting">
      <Toolbar.Group aria-label="Text style">
        <Toolbar.Button aria-label="Bold" aria-pressed="true">
          <Icon icon={boldIcon} decorative />
        </Toolbar.Button>
        <Toolbar.Button aria-label="Italic" aria-pressed="false">
          <Icon icon={italicIcon} decorative />
        </Toolbar.Button>
      </Toolbar.Group>
      <Toolbar.Separator />
      <Toolbar.Link href="/help">Help</Toolbar.Link>
    </Toolbar.Root>
  );
}

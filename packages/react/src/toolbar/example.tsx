"use client";

import "@culmen/css/toolbar.css";
import { boldIcon, italicIcon } from "@culmen/icons";
import { useState } from "react";
import { Icon } from "../icon/index.ts";
import { Toolbar } from "./index.ts";

export function Example() {
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  return (
    <Toolbar.Root aria-label="Formatting">
      <Toolbar.Group aria-label="Text style">
        <Toolbar.Button
          aria-label="Bold"
          aria-pressed={bold ? "true" : "false"}
          onClick={() => setBold(!bold)}
        >
          <Icon icon={boldIcon} decorative />
        </Toolbar.Button>
        <Toolbar.Button
          aria-label="Italic"
          aria-pressed={italic ? "true" : "false"}
          onClick={() => setItalic(!italic)}
        >
          <Icon icon={italicIcon} decorative />
        </Toolbar.Button>
      </Toolbar.Group>
      <Toolbar.Separator />
      <Toolbar.Link href="/help">Help</Toolbar.Link>
    </Toolbar.Root>
  );
}

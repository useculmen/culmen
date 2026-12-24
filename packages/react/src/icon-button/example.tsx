"use client";

import "@culmen/css/icon-button.css";
import { closeIcon } from "@culmen/icons";
import { IconButton } from "./index.ts";

export function Example() {
  return <IconButton icon={closeIcon} aria-label="Close" onClick={() => history.back()} />;
}

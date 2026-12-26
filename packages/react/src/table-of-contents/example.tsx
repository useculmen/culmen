"use client";

import "@culmen/css/table-of-contents.css";
import { TableOfContents } from "./index.ts";

export function Example() {
  return (
    <TableOfContents
      items={[
        { id: "install", label: "Install" },
        { id: "with-a-theme", label: "With a theme", level: 2 },
        { id: "first-page", label: "Your first page" },
      ]}
    />
  );
}

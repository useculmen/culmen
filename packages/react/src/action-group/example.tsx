"use client";

import "@culmen/css/action-group.css";
import "@culmen/css/page-header.css";
import { addIcon, downloadIcon, uploadIcon } from "@culmen/icons";
import { useState } from "react";
import { PageHeader } from "../page-header/index.ts";
import { ActionGroup } from "./index.ts";

const actions = [
  { value: "import", label: "Import", icon: uploadIcon },
  { value: "export", label: "Export", icon: downloadIcon },
  { value: "new", label: "New order", icon: addIcon, primary: true },
];

export function Example() {
  const [last, setLast] = useState("");
  return (
    <PageHeader
      title="Orders"
      description={last && `Last action: ${last}`}
      actions={<ActionGroup actions={actions} onAction={setLast} />}
    />
  );
}

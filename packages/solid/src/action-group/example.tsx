import "@culmen/css/action-group.css";
import "@culmen/css/page-header.css";
import { addIcon, downloadIcon, uploadIcon } from "@culmen/icons";
import { createSignal } from "solid-js";
import { PageHeader } from "../page-header/page-header.tsx";
import { ActionGroup } from "./action-group.tsx";

const actions = [
  { value: "import", label: "Import", icon: uploadIcon },
  { value: "export", label: "Export", icon: downloadIcon },
  { value: "new", label: "New order", icon: addIcon, primary: true },
];

export function Example() {
  const [last, setLast] = createSignal("");
  return (
    <PageHeader
      title="Orders"
      description={last() && `Last action: ${last()}`}
      actions={<ActionGroup actions={actions} onAction={setLast} />}
    />
  );
}

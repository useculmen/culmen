import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/page-header.css";
import { createSignal } from "solid-js";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { PageHeader } from "./page-header.tsx";

export function Example() {
  const [isSent, setSent] = createSignal(false);
  return (
    <PageHeader
      title="Invoice 1042"
      documentTitle="Invoice 1042 · Billing"
      status={
        <Badge variant={isSent() ? "success" : "warning"}>{isSent() ? "Sent" : "Draft"}</Badge>
      }
      description="Due on January 30."
      actions={<Button onClick={() => setSent(true)}>Send</Button>}
    />
  );
}

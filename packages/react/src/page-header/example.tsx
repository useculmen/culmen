"use client";

import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/page-header.css";
import { useState } from "react";
import { Badge } from "../badge/index.ts";
import { Button } from "../button/index.ts";
import { PageHeader } from "./index.ts";

export function Example() {
  const [isSent, setSent] = useState(false);
  return (
    <PageHeader
      title="Invoice 1042"
      documentTitle="Invoice 1042 · Billing"
      status={<Badge variant={isSent ? "success" : "warning"}>{isSent ? "Sent" : "Draft"}</Badge>}
      description="Due on January 30."
      actions={<Button onClick={() => setSent(true)}>Send</Button>}
    />
  );
}

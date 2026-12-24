"use client";

import "@culmen/css/approval-request.css";
import "@culmen/css/text.css";
import { useState } from "react";
import { Text } from "../text/index.ts";
import { ApprovalRequest } from "./index.ts";

export function Example() {
  const [answer, setAnswer] = useState<"approved" | "denied">();
  if (answer) return <Text>The search was {answer}.</Text>;
  return (
    <ApprovalRequest
      title="Allow search_docs to run?"
      onApprove={() => setAnswer("approved")}
      onDeny={() => setAnswer("denied")}
    >
      Searches the public docs for “streaming markdown”. Reads only.
    </ApprovalRequest>
  );
}

"use client";

import "@culmen/css/button.css";
import "@culmen/css/checklist.css";
import { useState } from "react";
import { Button } from "../button/button.tsx";
import { Checklist } from "./index.ts";

export function Example() {
  const [isInvited, setIsInvited] = useState(false);
  return (
    <Checklist
      title="Get started"
      tasks={[
        { id: "project", label: "Create a project", status: "done" },
        {
          id: "invite",
          label: "Invite your team",
          status: isInvited ? "done" : "pending",
        },
      ]}
    >
      {({ id }) =>
        id === "invite" && (
          <Button size="sm" onClick={() => setIsInvited(true)}>
            Invite people
          </Button>
        )
      }
    </Checklist>
  );
}

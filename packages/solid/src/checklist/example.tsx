import "@culmen/css/button.css";
import "@culmen/css/checklist.css";
import { createSignal } from "solid-js";
import { Button } from "../button/button.tsx";
import { Checklist } from "./checklist.tsx";

export function Example() {
  const [isInvited, setIsInvited] = createSignal(false);
  return (
    <Checklist
      title="Get started"
      tasks={[
        { id: "project", label: "Create a project", status: "done" },
        {
          id: "invite",
          label: "Invite your team",
          status: isInvited() ? "done" : "pending",
        },
      ]}
    >
      {(task) =>
        task().id === "invite" && (
          <Button size="sm" onClick={() => setIsInvited(true)}>
            Invite people
          </Button>
        )
      }
    </Checklist>
  );
}

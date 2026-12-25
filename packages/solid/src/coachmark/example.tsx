import "@culmen/css/coachmark.css";
import { createSignal } from "solid-js";
import { Button } from "../button/button.tsx";
import { Coachmark } from "./coachmark.tsx";

export function Example() {
  const [seen, setSeen] = createSignal(false);
  return (
    <Coachmark
      title="Export to a file"
      description="Send a report to people outside the app."
      seen={seen()}
      onSeenChange={setSeen}
    >
      <Button variant="outline">Export</Button>
    </Coachmark>
  );
}

import "@culmen/css/tour.css";
import { createSignal } from "solid-js";
import { Button } from "../button/button.tsx";
import { Tour } from "./tour.tsx";

export function Example() {
  const [open, setOpen] = createSignal(false);
  return (
    <>
      <Button id="create">New issue</Button>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Take the tour
      </Button>
      <Tour
        open={open()}
        onOpenChange={setOpen}
        steps={[
          {
            target: "#create",
            title: "Report a problem",
            description: "Write down what went wrong.",
          },
          { title: "You are ready", description: "Take the tour again at any time." },
        ]}
      />
    </>
  );
}

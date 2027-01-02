import "@culmen/css/markdown.css";
import "@culmen/css/response-compare.css";
import { createSignal } from "solid-js";
import { Markdown } from "../markdown/markdown.tsx";
import { ResponseCompare } from "./response-compare.tsx";

const responses = [
  { id: "swift", label: "Swift 2", description: "1.2 s", text: "Pin the list to its end." },
  {
    id: "deep",
    label: "Deep 2",
    description: "8 s",
    text: "Follow only while the reader is there.",
  },
];

export function Example() {
  const [chosen, setChosen] = createSignal<string | null>("deep");
  return (
    <ResponseCompare
      aria-label="Responses to your question"
      responses={responses}
      primary={chosen()}
      onPrimaryChange={setChosen}
    >
      {(response) => <Markdown>{response().text}</Markdown>}
    </ResponseCompare>
  );
}

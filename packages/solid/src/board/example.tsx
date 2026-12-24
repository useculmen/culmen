import "@culmen/css/board.css";
import { createSignal } from "solid-js";
import { Board } from "./board.tsx";

export function Example() {
  const [cards, setCards] = createSignal([
    { id: "copy", label: "Write the email", column: "todo" },
    { id: "page", label: "Build the page", column: "doing" },
    { id: "name", label: "Pick a name", column: "done" },
  ]);
  return (
    <Board
      aria-label="Launch plan"
      columns={[
        { id: "todo", label: "To do" },
        { id: "doing", label: "In progress", limit: 1 },
        { id: "done", label: "Done" },
      ]}
      cards={cards()}
      onCardsChange={setCards}
    />
  );
}

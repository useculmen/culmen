import "@culmen/css/board.css";
import { Board } from "./board.tsx";

export function Example() {
  return (
    <Board
      aria-label="Launch plan"
      columns={[
        { id: "todo", label: "To do" },
        { id: "doing", label: "In progress", limit: 1 },
        { id: "done", label: "Done" },
      ]}
      defaultCards={[
        { id: "copy", label: "Write the email", column: "todo" },
        { id: "page", label: "Build the page", column: "doing" },
        { id: "name", label: "Pick a name", column: "done" },
      ]}
    />
  );
}

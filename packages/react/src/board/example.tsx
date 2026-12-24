"use client";

import "@culmen/css/board.css";
import { useState } from "react";
import { Board } from "./board.tsx";

const columns = [
  { id: "todo", label: "To do" },
  { id: "doing", label: "In progress", limit: 1 },
  { id: "done", label: "Done" },
];

export function Example() {
  const [cards, setCards] = useState([
    { id: "copy", label: "Write the email", column: "todo" },
    { id: "page", label: "Build the page", column: "doing" },
    { id: "name", label: "Pick a name", column: "done" },
  ]);
  return (
    <Board aria-label="Launch plan" columns={columns} cards={cards} onCardsChange={setCards} />
  );
}

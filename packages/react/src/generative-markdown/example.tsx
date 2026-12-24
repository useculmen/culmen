"use client";

import "@culmen/css/generative-markdown.css";
import { GenerativeMarkdown } from "./index.ts";

const response = `The Team plan fits you.

<Alert title="Prices change on 1 March" variant="warning" />

<NumberField label="Seats" min={1} max={10} value={{"@path": "/seats"}} />
`;

export function Example() {
  return <GenerativeMarkdown defaultData={{ seats: 3 }}>{response}</GenerativeMarkdown>;
}

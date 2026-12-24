"use client";

import "@culmen/css/prose.css";
import { Prose } from "./index.ts";

export function Example() {
  return (
    <Prose size="lg">
      <h2>Moving to the new upload client</h2>
      <p>
        The client now retries a failed upload on its own. Most apps need <strong>one edit</strong>.
      </p>
      <ul>
        <li>Network errors are retried.</li>
        <li>
          A <code>4xx</code> answer is not.
        </li>
      </ul>
    </Prose>
  );
}

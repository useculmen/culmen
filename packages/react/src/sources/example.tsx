"use client";

import "@culmen/css/sources.css";
import { Sources } from "./index.ts";

export function Example() {
  return (
    <Sources
      sources={[
        {
          id: "source-1",
          title: "Retry-After header",
          url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After",
        },
      ]}
    />
  );
}

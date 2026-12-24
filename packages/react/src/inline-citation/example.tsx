"use client";

import "@culmen/css/inline-citation.css";
import "@culmen/css/sources.css";
import "@culmen/css/text.css";
import { Sources } from "../sources/index.ts";
import { Text } from "../text/index.ts";
import { InlineCitation } from "./index.ts";

const source = {
  id: "source-1",
  title: "Retry-After header",
  url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After",
};

export function Example() {
  return (
    <>
      <Text as="p">
        Wait the number of seconds the server names
        <InlineCitation href="#source-1" aria-label="Source 1: Retry-After header" source={source}>
          1
        </InlineCitation>
        .
      </Text>
      <Sources sources={[source]} />
    </>
  );
}

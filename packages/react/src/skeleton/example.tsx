"use client";

import "@culmen/css/skeleton.css";
import "@culmen/css/text.css";
import { Suspense, use } from "react";
import { Text } from "../text/index.ts";
import { Skeleton } from "./index.ts";

const name = fetch("/api/me").then((response) => response.text());

function Name() {
  return <Text>{use(name)}</Text>;
}

export function Example() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Name />
    </Suspense>
  );
}

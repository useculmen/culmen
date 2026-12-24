import "@culmen/css/skeleton.css";
import "@culmen/css/text.css";
import { createMemo, Loading } from "solid-js";
import { Text } from "../text/text.tsx";
import { Skeleton } from "./skeleton.tsx";

export function Example() {
  const name = createMemo(() => fetch("/api/me").then((response) => response.text()));
  return (
    <Loading fallback={<Skeleton />}>
      <Text>{name()}</Text>
    </Loading>
  );
}

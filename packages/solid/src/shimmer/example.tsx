import "@culmen/css/shimmer.css";
import "@culmen/css/text.css";
import { Text } from "../text/text.tsx";
import { Shimmer } from "./shimmer.tsx";

export function Example() {
  return (
    <Text as="p">
      <Shimmer>Reading upload.ts</Shimmer>
    </Text>
  );
}

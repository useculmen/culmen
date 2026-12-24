import "@culmen/css/highlight.css";
import "@culmen/css/text.css";
import { Text } from "../text/text.tsx";
import { Highlight } from "./highlight.tsx";

export function Example() {
  return (
    <Text>
      <Highlight text="Retry the upload after a timeout" query="upload" />
    </Text>
  );
}

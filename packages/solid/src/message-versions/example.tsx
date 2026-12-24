import "@culmen/css/message-versions.css";
import "@culmen/css/text.css";
import { createSignal } from "solid-js";
import { Text } from "../text/text.tsx";
import { MessageVersions } from "./message-versions.tsx";

export function Example() {
  const responses = ["Use a loop.", "Use a loop that waits longer each time."];
  const [version, setVersion] = createSignal(2);
  return (
    <>
      <Text>{responses[version() - 1]}</Text>
      <MessageVersions value={version()} onValueChange={setVersion} total={responses.length} />
    </>
  );
}

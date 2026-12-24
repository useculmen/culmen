"use client";

import "@culmen/css/message-versions.css";
import "@culmen/css/text.css";
import { useState } from "react";
import { Text } from "../text/index.ts";
import { MessageVersions } from "./index.ts";

export function Example() {
  const responses = ["Use a loop.", "Use a loop that waits longer each time."];
  const [version, setVersion] = useState(2);
  return (
    <>
      <Text>{responses[version - 1]}</Text>
      <MessageVersions value={version} onValueChange={setVersion} total={responses.length} />
    </>
  );
}

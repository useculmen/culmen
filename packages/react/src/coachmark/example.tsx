"use client";

import "@culmen/css/coachmark.css";
import { useState } from "react";
import { Button } from "../button/button.tsx";
import { Coachmark } from "./index.ts";

export function Example() {
  const [seen, setSeen] = useState(false);
  return (
    <Coachmark
      title="Export to a file"
      description="Send a report to people outside the app."
      seen={seen}
      onSeenChange={setSeen}
    >
      <Button variant="outline">Export</Button>
    </Coachmark>
  );
}

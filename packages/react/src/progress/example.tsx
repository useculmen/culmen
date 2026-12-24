"use client";

import "@culmen/css/progress.css";
import { Progress } from "./index.ts";

export function Example() {
  return <Progress label="Uploading report" value={40} />;
}

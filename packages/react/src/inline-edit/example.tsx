"use client";

import "@culmen/css/inline-edit.css";
import { useState } from "react";
import { InlineEdit } from "./index.ts";

export function Example() {
  const [name, setName] = useState("Apollo launch plan");
  return <InlineEdit label="project name" value={name} onValueChange={setName} required />;
}

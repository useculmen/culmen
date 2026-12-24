"use client";

import "@culmen/css/description-list.css";
import { DescriptionList } from "./index.ts";

export function Example() {
  return (
    <DescriptionList
      items={[
        { term: "Owner", details: "Ada Okafor" },
        { term: "Team", details: "Platform" },
        { term: "Due", details: "October 22, 2026" },
      ]}
    />
  );
}

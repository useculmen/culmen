"use client";

import "@culmen/css/avatar-group.css";
import { AvatarGroup } from "./index.ts";

export function Example() {
  return (
    <AvatarGroup
      aria-label="Members of the design channel"
      people={[{ name: "Ada Reyes" }, { name: "Ben Ito" }, { name: "Cal Okoye" }]}
    />
  );
}

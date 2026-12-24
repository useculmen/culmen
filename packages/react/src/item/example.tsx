"use client";

import "@culmen/css/avatar.css";
import "@culmen/css/badge.css";
import "@culmen/css/item.css";
import { Avatar } from "../avatar/index.ts";
import { Badge } from "../badge/index.ts";
import { Item } from "./index.ts";

export function Example() {
  return (
    <Item
      media={<Avatar name="Ada Reyes" />}
      title="Ada Reyes"
      description="ada@example.com"
      actions={<Badge>Owner</Badge>}
    />
  );
}

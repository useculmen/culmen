import "@culmen/css/avatar.css";
import "@culmen/css/badge.css";
import "@culmen/css/item.css";
import { Avatar } from "../avatar/avatar.tsx";
import { Badge } from "../badge/badge.tsx";
import { Item } from "./item.tsx";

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

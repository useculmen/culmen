import "@culmen/css/avatar-group.css";
import { AvatarGroup } from "./avatar-group.tsx";

export function Example() {
  return (
    <AvatarGroup
      aria-label="Members of the design channel"
      people={[{ name: "Ada Reyes" }, { name: "Ben Ito" }, { name: "Cal Okoye" }]}
    />
  );
}

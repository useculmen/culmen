import "@culmen/css/description-list.css";
import { DescriptionList } from "./description-list.tsx";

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

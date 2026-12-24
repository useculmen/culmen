import "@culmen/css/card.css";
import "@culmen/css/description-list.css";
import { Card } from "@culmen/solid/card";
import { DescriptionList, type DescriptionListEntry } from "@culmen/solid/description-list";

export function Details(props: { title: string; items: readonly DescriptionListEntry[] }) {
  return (
    <Card.Root>
      <Card.Title level={2}>{props.title}</Card.Title>
      <DescriptionList items={props.items} />
    </Card.Root>
  );
}

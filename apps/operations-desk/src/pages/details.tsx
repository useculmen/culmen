import "@culmen/css/card.css";
import "@culmen/css/description-list.css";
import { Card } from "@culmen/solid/card";
import { DescriptionList, type DescriptionListEntry } from "@culmen/solid/description-list";

export function Details(props: { title: string; items: readonly DescriptionListEntry[] }) {
  return (
    <Card title={props.title} headingLevel={2}>
      <DescriptionList items={props.items} />
    </Card>
  );
}

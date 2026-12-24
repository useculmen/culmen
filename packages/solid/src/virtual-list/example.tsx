import "@culmen/css/item.css";
import "@culmen/css/virtual-list.css";
import { Item } from "../item/item.tsx";
import { VirtualList } from "./virtual-list.tsx";

const deliveries = Array.from({ length: 10_000 }, (_, at) => ({
  id: String(at),
  title: `Delivery ${at + 1}`,
}));

export function Example() {
  return (
    <div style={{ "block-size": "20rem" }}>
      <VirtualList
        aria-label="Deliveries"
        items={deliveries}
        itemKey={(delivery) => delivery.id}
        estimateSize={48}
      >
        {(delivery) => <Item title={delivery().title} />}
      </VirtualList>
    </div>
  );
}

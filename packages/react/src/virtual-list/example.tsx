"use client";

import "@culmen/css/item.css";
import "@culmen/css/virtual-list.css";
import { Item } from "../item/index.ts";
import { VirtualList } from "./index.ts";

const deliveries = Array.from({ length: 10_000 }, (_, at) => ({
  id: String(at),
  title: `Delivery ${at + 1}`,
}));

export function Example() {
  return (
    <div style={{ blockSize: "20rem" }}>
      <VirtualList
        aria-label="Deliveries"
        items={deliveries}
        itemKey={(delivery) => delivery.id}
        estimateSize={48}
      >
        {(delivery) => <Item title={delivery.title} />}
      </VirtualList>
    </div>
  );
}

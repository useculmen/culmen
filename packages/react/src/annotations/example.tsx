"use client";

import "@culmen/css/annotations.css";
import type { Annotation } from "@culmen/core";
import { useState } from "react";
import { Annotations } from "./annotations.tsx";

export function Example() {
  const [items, setItems] = useState<readonly Annotation[]>([]);
  const settle = (id: string, resolved: boolean) =>
    setItems((all) => all.map((item) => (item.id === id ? { ...item, resolved } : item)));
  return (
    <Annotations
      items={items}
      onAdd={(comment) => {
        setItems((all) => [
          ...all,
          { id: crypto.randomUUID(), author: "You", time: "Now", ...comment },
        ]);
      }}
      onResolve={(id) => settle(id, true)}
      onReopen={(id) => settle(id, false)}
    >
      <p>The migration will add a column to 2 million rows. It runs in batches of 5,000.</p>
    </Annotations>
  );
}

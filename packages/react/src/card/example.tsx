"use client";

import "@culmen/css/button.css";
import "@culmen/css/card.css";
import { Button } from "../button/index.ts";
import { Card } from "./index.ts";

export function Example() {
  return (
    <Card
      title="Team plan"
      description="For groups of up to ten people."
      footer={<Button>Choose plan</Button>}
    >
      $24 a month for each seat, billed every year.
    </Card>
  );
}

"use client";

import "@culmen/css/card.css";
import "@culmen/css/grid.css";
import { Card } from "../card/index.ts";
import { Grid } from "./index.ts";

const plans = ["Starter", "Team", "Business"];

export function Example() {
  return (
    <Grid gap="4">
      {plans.map((plan) => (
        <Card key={plan} title={plan} />
      ))}
    </Grid>
  );
}

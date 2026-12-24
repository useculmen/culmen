import "@culmen/css/card.css";
import "@culmen/css/grid.css";
import { For } from "solid-js";
import { Card } from "../card/card.tsx";
import { Grid } from "./grid.tsx";

const plans = ["Starter", "Team", "Business"];

export function Example() {
  return (
    <Grid gap="4">
      <For each={plans}>{(plan) => <Card title={plan} />}</For>
    </Grid>
  );
}

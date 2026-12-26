"use client";

import "@culmen/css/sankey.css";
import { Sankey } from "./index.ts";

const visits = [
  { from: "Search", to: "Pricing", people: 1400 },
  { from: "Newsletter", to: "Pricing", people: 600 },
  { from: "Pricing", to: "Signed up", people: 700 },
  { from: "Pricing", to: "Left", people: 1300 },
];

export function Example() {
  return (
    <Sankey
      aria-label="Visits from source to outcome"
      data={visits}
      source="from"
      sourceLabel="From"
      target="to"
      targetLabel="To"
      value="people"
      valueLabel="Visitors"
    />
  );
}

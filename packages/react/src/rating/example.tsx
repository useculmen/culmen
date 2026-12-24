"use client";

import "@culmen/css/rating.css";
import { Rating } from "./rating.tsx";

export function Example() {
  return <Rating label="How helpful was this answer?" name="rating" defaultValue={4} />;
}

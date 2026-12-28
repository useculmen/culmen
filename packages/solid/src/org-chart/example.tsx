import "@culmen/css/org-chart.css";
import { createSignal } from "solid-js";
import { OrgChart, type OrgPerson } from "./org-chart.tsx";

const people: OrgPerson[] = [
  { id: "ada", name: "Ada Reyes", title: "Chief executive" },
  { id: "ben", name: "Ben Ito", title: "Head of engineering", managerId: "ada" },
  { id: "cal", name: "Cal Okoye", title: "Head of design", managerId: "ada" },
  { id: "eli", name: "Eli Park", title: "Platform lead", managerId: "ben" },
];

export function Example() {
  const [open, setOpen] = createSignal<string | null>("eli");
  return <OrgChart people={people} value={open()} onValueChange={setOpen} />;
}

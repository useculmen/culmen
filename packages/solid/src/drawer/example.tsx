import "@culmen/css/drawer.css";
import { Drawer } from "./drawer.tsx";

export function Example() {
  return (
    <Drawer.Root side="right">
      <Drawer.Trigger variant="outline">Filters</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Title>Filters</Drawer.Title>
        <Drawer.Description>Narrow the list of projects by owner and status.</Drawer.Description>
        <Drawer.Close variant="outline">Done</Drawer.Close>
      </Drawer.Content>
    </Drawer.Root>
  );
}

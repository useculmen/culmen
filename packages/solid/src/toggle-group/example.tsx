import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import { Toggle } from "../toggle/toggle.tsx";
import { ToggleGroup } from "./toggle-group.tsx";

export function Example() {
  return (
    <ToggleGroup aria-label="Text alignment" defaultValue={["start"]} deselectable={false}>
      <Toggle variant="outline" value="start">
        Start
      </Toggle>
      <Toggle variant="outline" value="center">
        Center
      </Toggle>
      <Toggle variant="outline" value="end">
        End
      </Toggle>
    </ToggleGroup>
  );
}

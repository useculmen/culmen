import "@culmen/css/button.css";
import "@culmen/css/button-group.css";
import { Button } from "../button/button.tsx";
import { ButtonGroup } from "./button-group.tsx";

export function Example() {
  return (
    <ButtonGroup aria-label="Text alignment">
      <Button variant="outline">Left</Button>
      <Button variant="outline">Center</Button>
      <Button variant="outline">Right</Button>
    </ButtonGroup>
  );
}

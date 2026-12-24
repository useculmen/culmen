import "@culmen/css/icon-button.css";
import { closeIcon } from "@culmen/icons";
import { IconButton } from "./icon-button.tsx";

export function Example() {
  return <IconButton icon={closeIcon} aria-label="Close" onClick={() => history.back()} />;
}

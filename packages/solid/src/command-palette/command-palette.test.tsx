import "@culmen/css/command-palette.css";
import { commandPaletteItems, describeCommandPalette } from "@culmen/conformance/command-palette";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { CommandPalette } from "./command-palette.tsx";

describeCommandPalette((props, container) => {
  const dispose = render(
    () => <CommandPalette {...props} items={commandPaletteItems} />,
    container,
  );
  flush();
  return dispose;
});

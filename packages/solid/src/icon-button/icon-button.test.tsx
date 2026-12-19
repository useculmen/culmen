import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import { describeIconButton, iconSprite } from "@culmen/conformance/icon-button";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { IconProvider } from "../icon/icon.tsx";
import { IconButton } from "./icon-button.tsx";

describeIconButton((props, container) => {
  const dispose = render(
    () => (
      <IconProvider sprite={iconSprite}>
        <IconButton {...props} />
      </IconProvider>
    ),
    container,
  );
  flush();
  return dispose;
});

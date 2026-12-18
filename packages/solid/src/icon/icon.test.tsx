import "@culmen/css/icon.css";
import { describeIcon, iconSprite } from "@culmen/conformance/icon";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Icon, IconProvider } from "./icon.tsx";

describeIcon(({ label, ...props }, container) => {
  const dispose = render(
    () => (
      <IconProvider sprite={iconSprite}>
        {label === undefined ? <Icon {...props} decorative /> : <Icon {...props} label={label} />}
      </IconProvider>
    ),
    container,
  );
  flush();
  return dispose;
});

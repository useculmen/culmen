import "@culmen/css/scope-switcher.css";
import "@culmen/css/sidebar.css";
import { describeScopeSwitcher, scopesFixture } from "@culmen/conformance/scope-switcher";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { ScopeSwitcher } from "./scope-switcher.tsx";

describeScopeSwitcher((props, container) => {
  const dispose = render(
    () => (
      <ScopeSwitcher label="Organization" scopes={scopesFixture} defaultValue="acme" {...props} />
    ),
    container,
  );
  flush();
  return dispose;
});

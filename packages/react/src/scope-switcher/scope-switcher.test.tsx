import "@culmen/css/scope-switcher.css";
import "@culmen/css/sidebar.css";
import { describeScopeSwitcher, scopesFixture } from "@culmen/conformance/scope-switcher";
import { mount } from "../story-support/mount.tsx";
import { ScopeSwitcher } from "./scope-switcher.tsx";

describeScopeSwitcher(({ class: className, ...props }, container) =>
  mount(
    <ScopeSwitcher
      label="Organization"
      scopes={scopesFixture}
      defaultValue="acme"
      {...props}
      className={className}
    />,
    container,
  ),
);

import "@culmen/css/app-shell.css";
import { appShellFixture, describeAppShell } from "@culmen/conformance/app-shell";
import { mount } from "../story-support/mount.tsx";
import { AppShell } from "./index.ts";

describeAppShell(({ class: className, ...props }, container) =>
  mount(
    <AppShell.Root {...props} className={className}>
      <AppShell.Header>{appShellFixture.header}</AppShell.Header>
      <AppShell.Main>{appShellFixture.main}</AppShell.Main>
    </AppShell.Root>,
    container,
  ),
);

import "@culmen/css/app-shell.css";
import { appShellFixture, describeAppShell } from "@culmen/conformance/app-shell";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { AppShell } from "./app-shell.tsx";

describeAppShell((props, container) => {
  const dispose = render(
    () => (
      <AppShell.Root {...props}>
        <AppShell.Header>{appShellFixture.header}</AppShell.Header>
        <AppShell.Main>{appShellFixture.main}</AppShell.Main>
      </AppShell.Root>
    ),
    container,
  );
  flush();
  return dispose;
});

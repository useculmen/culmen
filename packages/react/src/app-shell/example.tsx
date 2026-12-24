"use client";

import "@culmen/css/app-shell.css";
import "@culmen/css/heading.css";
import { Heading } from "../heading/index.ts";
import { AppShell } from "./index.ts";

export function Example() {
  return (
    <AppShell.Root>
      <AppShell.Header>
        <strong>Acme</strong>
      </AppShell.Header>
      <AppShell.Main>
        <Heading level={1}>Projects</Heading>
      </AppShell.Main>
    </AppShell.Root>
  );
}

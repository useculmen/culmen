import "@culmen/css/app-shell.css";
import "@culmen/css/heading.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/tabs.css";
import "@culmen/css/toast.css";
import { urlText } from "@culmen/core/url-state";
import { moonIcon, sunIcon } from "@culmen/icons";
import { AppShell } from "@culmen/solid/app-shell";
import { Heading } from "@culmen/solid/heading";
import { IconButton } from "@culmen/solid/icon-button";
import { Tabs } from "@culmen/solid/tabs";
import { ThemeProvider, useTheme } from "@culmen/solid/theme";
import { Toaster } from "@culmen/solid/toast";
import { createUrlState } from "@culmen/solid/url-state";
import { createEffect, Match, Switch, untrack } from "solid-js";
import { BuildPage } from "./build/build-page.tsx";
import { ResultsPage } from "./results/results-page.tsx";
import { RunsPage } from "./runs/runs-page.tsx";
import type { Backend } from "./studio/backend.ts";
import { createSampleBackend } from "./studio/sample-backend.ts";
import { createStudio, StudioContext } from "./studio/studio.ts";

const pages = { build: "Build", runs: "Runs", results: "Results" } as const;

type Page = keyof typeof pages;

function ThemeButton() {
  const { resolvedMode, setMode } = useTheme();
  const isDark = () => resolvedMode() === "dark";
  return (
    <IconButton
      icon={isDark() ? sunIcon : moonIcon}
      variant="ghost"
      aria-label={isDark() ? "Use light mode" : "Use dark mode"}
      onClick={() => setMode(isDark() ? "light" : "dark")}
    />
  );
}

function WorkflowStudio(props: { createBackend: () => Backend }) {
  const studio = createStudio(untrack(() => props.createBackend()));
  const [address, setPage] = createUrlState("page", urlText("build"), { history: "push" });
  const [openRun, setOpenRun] = createUrlState("run", urlText());
  const page = (): Page => {
    const name = address();
    return name !== null && Object.hasOwn(pages, name) ? (name as Page) : "build";
  };

  createEffect(page, (name) => {
    document.title = `${pages[name]} · Answer new tickets`;
  });

  return (
    <StudioContext value={studio}>
      <AppShell.Root>
        <Tabs.Root class="page" value={page()} onValueChange={(next) => setPage(next)}>
          <header class="bar">
            <Heading level={1} size="lg">
              Answer new tickets
            </Heading>
            <Tabs.List aria-label="Workflow">
              <Tabs.Tab value="build">Build</Tabs.Tab>
              <Tabs.Tab value="runs">Runs</Tabs.Tab>
              <Tabs.Tab value="results">Results</Tabs.Tab>
            </Tabs.List>
            <ThemeButton />
          </header>
          <AppShell.Main class="main">
            <Tabs.Panel class="panel" value={page()}>
              <Switch>
                <Match when={page() === "build"}>
                  <BuildPage />
                </Match>
                <Match when={page() === "runs"}>
                  <RunsPage open={openRun()} onOpen={setOpenRun} />
                </Match>
                <Match when={page() === "results"}>
                  <ResultsPage />
                </Match>
              </Switch>
            </Tabs.Panel>
          </AppShell.Main>
        </Tabs.Root>
        <Toaster toaster={studio.toaster} side="bottom" align="end" />
      </AppShell.Root>
    </StudioContext>
  );
}

export function App(props: { createBackend?: () => Backend }) {
  return (
    <ThemeProvider>
      <WorkflowStudio createBackend={props.createBackend ?? createSampleBackend} />
    </ThemeProvider>
  );
}

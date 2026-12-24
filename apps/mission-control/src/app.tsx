import "@culmen/css/app-shell.css";
import "@culmen/css/button.css";
import "@culmen/css/command-palette.css";
import "@culmen/css/empty.css";
import "@culmen/css/heading.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/request-inbox.css";
import "@culmen/css/run-tree.css";
import "@culmen/css/split-view.css";
import "@culmen/css/stack.css";
import { requestFromRowId, requestRowId, requestRows, runRows } from "@culmen/core/engines/runs";
import { urlFlag, urlText } from "@culmen/core/url-state";
import { moonIcon, searchIcon, sunIcon } from "@culmen/icons";
import { AppShell } from "@culmen/solid/app-shell";
import { Button } from "@culmen/solid/button";
import { CommandPalette } from "@culmen/solid/command-palette";
import { Empty } from "@culmen/solid/empty";
import { Heading } from "@culmen/solid/heading";
import { IconButton } from "@culmen/solid/icon-button";
import { RequestInbox } from "@culmen/solid/request-inbox";
import { RunTree } from "@culmen/solid/run-tree";
import { SplitView } from "@culmen/solid/split-view";
import { Stack } from "@culmen/solid/stack";
import { ThemeProvider, useTheme } from "@culmen/solid/theme";
import { createUrlState } from "@culmen/solid/url-state";
import { createEffect, createMemo, createSignal, flush, Show } from "solid-js";
import { createFleet, FleetContext, type Connect } from "./fleet/fleet.ts";
import { startSampleAgents } from "./fleet/sample-agents.ts";
import { RunPage, runHeading } from "./runs/run.tsx";
import { openRequest } from "./runs/request.tsx";

const focusRun = () => document.getElementById(runHeading)?.focus();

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

function MissionControl(props: { connect: Connect }) {
  const fleet = createFleet((log) => props.connect(log));
  const [openId, setOpenId] = createUrlState("run", urlText(), { history: "push" });
  const [isReplay, setReplay] = createUrlState("replay", urlFlag);
  const [isSearching, setSearching] = createSignal(false);
  const [chosen, setChosen] = createSignal<string | null>(null);
  let list!: HTMLDivElement;
  let lastFocus: Element | undefined;
  let hasChosen = false;

  const run = createMemo(() => fleet.find(openId()));
  const requests = createMemo(() => requestRows(fleet.state(), Date.now()));
  const runs = createMemo(() => runRows(fleet.state(), Date.now()));
  const request = createMemo(() => {
    const open = run();
    return open && openRequest(open, chosen());
  });
  const openRow = () => {
    const open = request();
    return open ? requestRowId(run()!.id, open.id) : null;
  };
  const focusList = () =>
    list.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')?.focus();
  const open = (id: string) => {
    setOpenId(id);
    setReplay(false);
    flush();
    focusRun();
  };
  const close = () => {
    setOpenId(null);
    setReplay(false);
    flush();
    focusList();
  };
  const waiting = createMemo(() => requests().length);

  createEffect(
    () => [run()?.title ?? "Runs", waiting()] as const,
    ([title, count]) => {
      document.title = `${count > 0 ? `(${count}) ` : ""}${title} · Mission control`;
    },
  );
  createEffect(
    () => [openId(), run()?.status] as const,
    ([, status]) => {
      if (!lastFocus || lastFocus.checkVisibility()) return;
      if (status) focusRun();
      else focusList();
    },
  );

  return (
    <FleetContext value={fleet}>
      <AppShell.Root>
        <div class="page" onFocusIn={({ target }) => (lastFocus = target)}>
          <header class="bar">
            <Heading class="grow" level={1} size="md">
              Mission control
            </Heading>
            <IconButton
              icon={searchIcon}
              variant="ghost"
              aria-label="Go to a run"
              onClick={() => {
                hasChosen = false;
                setSearching(true);
              }}
            />
            <ThemeButton />
          </header>
          <AppShell.Main>
            <SplitView.Root
              open={openId() !== null}
              style={{ "--culmen-split-view-list-size": "24rem" }}
            >
              <SplitView.List>
                <div class="runs" ref={(element) => (list = element)}>
                  <Stack as="section" gap="2" aria-labelledby="waiting">
                    <Heading id="waiting" level={2} size="sm">
                      Waiting for you
                    </Heading>
                    <RequestInbox
                      items={requests()}
                      value={openRow()}
                      onValueChange={(id) => {
                        if (!id) return;
                        const { runId, requestId } = requestFromRowId(id);
                        setChosen(requestId);
                        open(runId);
                      }}
                      empty="No agent waits for you."
                    />
                  </Stack>
                  <Stack as="section" gap="2" aria-labelledby="runs">
                    <Heading id="runs" level={2} size="sm">
                      Runs
                    </Heading>
                    <RunTree
                      aria-labelledby="runs"
                      items={runs()}
                      value={openId()}
                      onValueChange={(id) => {
                        if (id) open(id);
                      }}
                    />
                  </Stack>
                </div>
              </SplitView.List>
              <SplitView.Detail>
                <Show
                  when={run()}
                  fallback={
                    <Empty.Root>
                      <Empty.Title level={2}>
                        {openId() ? "Run not found" : "No run is open"}
                      </Empty.Title>
                      <Empty.Description>
                        Choose a run to see its work, or a request to answer it.
                      </Empty.Description>
                      <Show when={openId()}>
                        <Empty.Actions>
                          <Button variant="outline" onClick={close}>
                            Show the runs
                          </Button>
                        </Empty.Actions>
                      </Show>
                    </Empty.Root>
                  }
                >
                  {(current) => (
                    <RunPage
                      run={current()}
                      request={request()}
                      isReplay={isReplay()}
                      onReplayChange={setReplay}
                      onOpen={setOpenId}
                      onClose={close}
                    />
                  )}
                </Show>
              </SplitView.Detail>
            </SplitView.Root>
          </AppShell.Main>
        </div>
        <CommandPalette
          open={isSearching()}
          onOpenChange={(isOpen) => {
            if (isOpen) hasChosen = false;
            setSearching(isOpen);
          }}
          shortcut="mod+k"
          label="Go to a run"
          items={[...fleet.state().runs.values()].map(({ id, title, agentId }) => ({
            value: id,
            label: title ?? id,
            keywords: agentId ? [agentId] : [],
          }))}
          finalFocus={() => (hasChosen ? document.getElementById(runHeading) : undefined)}
          onAction={(id) => {
            hasChosen = true;
            open(id);
          }}
        />
      </AppShell.Root>
    </FleetContext>
  );
}

export function App(props: { connect?: Connect }) {
  return (
    <ThemeProvider>
      <MissionControl connect={props.connect ?? startSampleAgents} />
    </ThemeProvider>
  );
}

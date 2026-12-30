import "@culmen/css/button.css";
import "@culmen/css/copy-button.css";
import "@culmen/css/menu.css";
import "@culmen/css/text.css";
import {
  drawView,
  newestVersion,
  openView,
  restoreView,
  setViewValue,
  shareView,
  type SavedView,
} from "@culmen/core/engines/views";
import { A2uiSurface } from "@culmen/solid/a2ui-surface";
import { Button } from "@culmen/solid/button";
import { CopyButton } from "@culmen/solid/copy-button";
import { Menu } from "@culmen/solid/menu";
import { Stack } from "@culmen/solid/stack";
import { Text } from "@culmen/solid/text";
import { createMemo, For, Show } from "solid-js";
import type { Run } from "../studio/run.ts";
import { catalogs } from "./catalog.ts";
import { sourceData } from "./sources.ts";

export const sharedLink = (view: SavedView) => {
  const link = new URL(location.href);
  link.search = String(
    new URLSearchParams({ page: "results", view: JSON.stringify(shareView(view, "shared")) }),
  );
  return link.href;
};

export function ViewContent(props: {
  saved: unknown;
  runs: readonly Run[];
  days: number;
  onChange: (view: SavedView) => void;
  onAsk?: (view: SavedView) => void;
}) {
  const opened = createMemo(() => openView(props.saved));
  const view = () => {
    const result = opened();
    return "view" in result ? result.view : undefined;
  };
  const problem = () => {
    const result = opened();
    return "problem" in result ? result.problem : undefined;
  };

  return (
    <Show when={view()} fallback={<Text tone="muted">{problem()}</Text>}>
      {(shown) => (
        <Stack gap="3" class="view">
          <A2uiSurface
            surface={
              drawView(shown(), {
                catalogs,
                data: sourceData(props.runs, props.days, shown().values),
              }).surface
            }
            catalogs={catalogs}
            onDataChange={(path, value) => props.onChange(setViewValue(shown(), path, value))}
          />
          <Show when={props.onAsk}>
            {(ask) => (
              <Stack direction="row" gap="2" wrap>
                <Button size="sm" variant="ghost" onClick={() => ask()(shown())}>
                  Change
                </Button>
                <CopyButton size="sm" variant="ghost" value={sharedLink(shown())}>
                  Copy link
                </CopyButton>
                <Show when={shown().versions.length > 1}>
                  <Menu.Root>
                    <Menu.Trigger size="sm" variant="ghost">
                      {`Version ${newestVersion(shown()).version}`}
                    </Menu.Trigger>
                    <Menu.Content align="start">
                      <For
                        each={shown().versions.slice(0, -1).toReversed()}
                        keyed={({ version }) => version}
                      >
                        {(entry) => (
                          <Menu.Item
                            onSelect={() => props.onChange(restoreView(shown(), entry().version))}
                          >
                            {`Go back to ${entry().version}: ${entry().prompt}`}
                          </Menu.Item>
                        )}
                      </For>
                    </Menu.Content>
                  </Menu.Root>
                </Show>
              </Stack>
            )}
          </Show>
        </Stack>
      )}
    </Show>
  );
}

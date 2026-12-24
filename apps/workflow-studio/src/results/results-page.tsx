import "@culmen/css/button.css";
import "@culmen/css/dashboard-grid.css";
import "@culmen/css/menu.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/toggle-group.css";
import "@culmen/css/toggle.css";
import { removeTile, returnTile } from "@culmen/core/engines/dashboard";
import { editIcon } from "@culmen/icons";
import { Button } from "@culmen/solid/button";
import { DashboardGrid } from "@culmen/solid/dashboard-grid";
import { Menu } from "@culmen/solid/menu";
import { Stack } from "@culmen/solid/stack";
import { Text } from "@culmen/solid/text";
import { undoAction } from "@culmen/solid/toast";
import { Toggle } from "@culmen/solid/toggle";
import { ToggleGroup } from "@culmen/solid/toggle-group";
import { createMemo, createSignal, For, Show, useContext } from "solid-js";
import { LoadProblem } from "../runs/load-problem.tsx";
import { since } from "../studio/numbers.ts";
import { StudioContext } from "../studio/studio.ts";
import { Ask } from "./ask.tsx";
import { TileContent } from "./tile-content.tsx";
import { addTile, columns, tileKinds, type TileKind } from "./tiles.ts";

const ranges = ["7", "14"];

const kinds = Object.keys(tileKinds) as TileKind[];

export function ResultsPage() {
  const studio = useContext(StudioContext);
  const [days, setDays] = createSignal("14");
  const [isEditing, setEditing] = createSignal(false);
  let page!: HTMLDivElement;

  const shown = createMemo(() => since(studio.runs(), Number(days())));
  const missing = createMemo(() =>
    kinds.filter((kind) => studio.tiles().every(({ id }) => id !== kind)),
  );
  const focusTile = (kind: TileKind) =>
    requestAnimationFrame(() => {
      const tile = page.querySelector<HTMLElement>(`[data-tile="${kind}"]`);
      tile?.scrollIntoView({ block: "nearest" });
      tile?.querySelector<HTMLElement>("button")?.focus();
    });
  const add = (kind: TileKind) => {
    if (missing().includes(kind)) {
      studio.changeTiles(addTile(studio.tiles(), kind));
      studio.toaster.success(`Added ${tileKinds[kind].label}`, {
        action: undoAction({
          label: "Undo",
          onAction: () => studio.changeTiles(removeTile(studio.tiles(), columns, { tile: kind })),
        }),
      });
    } else studio.toaster.info(`${tileKinds[kind].label} is already in the results`);
    focusTile(kind);
  };

  return (
    <div class="scroll" ref={(element) => (page = element)} tabindex={-1}>
      <LoadProblem onRetry={() => page.focus()} />
      <Show when={studio.history() === "loading"}>
        <Text tone="muted">Loading the runs</Text>
      </Show>
      <Show when={studio.history() === "ready"}>
        <Stack gap="4">
          <Stack direction="row" align="center" gap="2" wrap>
            <ToggleGroup
              class="push"
              aria-label="Time range"
              value={[days()]}
              deselectable={false}
              onValueChange={([next]: string[]) => setDays(next!)}
            >
              <For each={ranges}>
                {(range) => (
                  <Toggle value={range} variant="outline" size="sm">
                    {`${range} days`}
                  </Toggle>
                )}
              </For>
            </ToggleGroup>
            <Show when={isEditing() && missing().length > 0}>
              <Menu.Root>
                <Menu.Trigger variant="outline" size="sm">
                  Add a tile
                </Menu.Trigger>
                <Menu.Content align="end">
                  <For each={missing()}>
                    {(kind) => (
                      <Menu.Item onSelect={() => add(kind)}>{tileKinds[kind].label}</Menu.Item>
                    )}
                  </For>
                </Menu.Content>
              </Menu.Root>
            </Show>
            <Button
              size="sm"
              variant={isEditing() ? "solid" : "outline"}
              {...(!isEditing() && { startIcon: editIcon })}
              onClick={() => setEditing(!isEditing())}
            >
              {isEditing() ? "Done" : "Edit"}
            </Button>
          </Stack>
          <Ask onPin={add} />
          <DashboardGrid
            aria-label="Results of the workflow"
            headingLevel={2}
            readOnly={!isEditing()}
            tiles={studio.tiles()}
            onTilesChange={(tiles, { change }) => {
              studio.changeTiles(tiles);
              if (change.type !== "remove") return;
              const removed = change.before.find(({ id }) => id === change.tile);
              if (!removed) return;
              studio.toaster.info(`Removed ${removed.label}`, {
                action: undoAction({
                  label: "Undo",
                  onAction: () => studio.changeTiles(returnTile(studio.tiles(), columns, change)),
                }),
              });
            }}
          >
            {(tile) => <TileContent kind={tile.id} runs={shown()} days={Number(days())} />}
          </DashboardGrid>
        </Stack>
      </Show>
    </div>
  );
}

import "@culmen/css/button.css";
import "@culmen/css/dashboard-grid.css";
import "@culmen/css/menu.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/toggle-group.css";
import "@culmen/css/toggle.css";
import { urlText } from "@culmen/core/url-state";
import { removeTile, returnTile, sameValue } from "@culmen/core/engines/dashboard";
import {
  changeView,
  createView,
  restoreView,
  newestVersion,
  type SavedView,
  type ViewComponents,
} from "@culmen/core/engines/views";
import { editIcon } from "@culmen/icons";
import { Button } from "@culmen/solid/button";
import { createUrlState } from "@culmen/solid/url-state";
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
import type { Turn } from "../studio/questions.ts";
import { StudioContext } from "../studio/studio.ts";
import { Ask } from "./ask.tsx";
import { TileContent } from "./tile-content.tsx";
import { SharedView } from "./shared-view.tsx";
import { sourceNames } from "./sources.ts";
import { addTile, columns, isTileKind, tileKinds, type Tile, type TileKind } from "./tiles.ts";
import { ViewContent } from "./view-content.tsx";

const ranges = ["7", "14"];

const kinds = Object.keys(tileKinds) as TileKind[];

export function ResultsPage() {
  const studio = useContext(StudioContext);
  const [days, setDays] = createSignal("14");
  const [isEditing, setEditing] = createSignal(false);
  const [link, setLink] = createUrlState("view", urlText());
  let page!: HTMLDivElement;
  let askField!: HTMLTextAreaElement;

  const shown = createMemo(() => since(studio.runs(), Number(days())));
  const missing = createMemo(() =>
    kinds.filter((kind) => studio.tiles().every(({ id }) => id !== kind)),
  );
  const focusTile = (id: Tile["id"]) =>
    requestAnimationFrame(() => {
      const tile = page.querySelector<HTMLElement>(`[data-tile="${id}"]`);
      tile?.scrollIntoView({ block: "nearest" });
      tile?.querySelector<HTMLElement>("button")?.focus();
    });
  const added = (id: Tile["id"], label: string) => {
    studio.toaster.success(`Added ${label}`, {
      action: undoAction({
        label: "Undo",
        onAction: () => studio.changeTiles(removeTile(studio.tiles(), columns, { tile: id })),
      }),
    });
    focusTile(id);
  };
  const add = (kind: TileKind) => {
    studio.changeTiles(addTile(studio.tiles(), kind));
    added(kind, tileKinds[kind].label);
  };
  const keep = (view: SavedView) => {
    const id = studio.keepView(view);
    added(id, view.title);
    return id;
  };
  const keepAnswer = (
    { id, question, changing, values, keptAs }: Turn,
    components: ViewComponents,
  ) => {
    if (keptAs && studio.tiles().some((tile) => tile.id === keptAs)) {
      studio.toaster.info(`${question} is already in the results`);
      return focusTile(keptAs);
    }
    const draft = { components, sources: sourceNames, prompt: question };
    const view = changing && studio.viewOf(changing.id);
    if (!view)
      return studio.questions.setKept(id, keep(createView({ ...draft, title: question, values })));
    if (sameValue(newestVersion(view).components, components)) {
      studio.toaster.info(`${view.title} already looks like this`);
      return focusTile(`view-${view.id}`);
    }
    const before = newestVersion(view).version;
    studio.changeView(changeView(view, draft));
    studio.toaster.success(`Changed ${view.title}`, {
      action: undoAction({
        label: "Undo",
        onAction: () => {
          const now = studio.viewOf(view.id);
          if (now) studio.changeView(restoreView(now, before));
        },
      }),
    });
    focusTile(`view-${view.id}`);
  };
  const startChange = (view: SavedView) => {
    studio.questions.setChangingId(view.id);
    requestAnimationFrame(() => askField.focus());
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
          <Show when={link()}>
            {(text) => (
              <SharedView
                link={text()}
                runs={shown()}
                days={Number(days())}
                onKeep={(view) => {
                  setLink(null);
                  keep(view);
                }}
                onClose={() => {
                  setLink(null);
                  page.focus();
                }}
              />
            )}
          </Show>
          <Ask
            runs={shown()}
            days={Number(days())}
            onKeep={keepAnswer}
            fieldRef={(element) => (askField = element)}
          />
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
              const view = studio.views()[removed.id];
              studio.toaster.info(`Removed ${removed.label}`, {
                action: undoAction({
                  label: "Undo",
                  onAction: () =>
                    studio.changeTiles(returnTile(studio.tiles(), columns, change), {
                      ...(view !== undefined && { [removed.id]: view }),
                    }),
                }),
              });
            }}
          >
            {(tile) => (
              <Show
                when={isTileKind(tile.id) && tile.id}
                fallback={
                  <ViewContent
                    saved={studio.views()[tile.id]}
                    runs={shown()}
                    days={Number(days())}
                    onChange={studio.changeView}
                    onAsk={startChange}
                  />
                }
              >
                {(kind) => <TileContent kind={kind()} runs={shown()} days={Number(days())} />}
              </Show>
            )}
          </DashboardGrid>
        </Stack>
      </Show>
    </div>
  );
}

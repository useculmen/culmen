import type { ChangeOrigin } from "@culmen/core";
import { isFocusLost } from "@culmen/core/controls";
import { createMenuController } from "@ui-sdk/solid/menu";
import { createEffect, For, Show } from "solid-js";
import { Menu } from "../menu/menu.tsx";

export interface PivotChoice {
  label: string;
  isDisabled?: boolean;
  act: (origin: ChangeOrigin) => void;
}

export interface PivotMenuPlace {
  anchor: HTMLElement;
  label: string;
  summaries: readonly PivotChoice[];
  summary: number;
  choices: readonly PivotChoice[];
}

export interface PivotMenuProps {
  place: PivotMenuPlace;
  onClose: () => void;
  finalFocus: () => HTMLElement | null;
}

export function PivotMenu(props: PivotMenuProps) {
  const controller = createMenuController();
  createEffect(
    () => props.place,
    () => {
      void controller.open({ focus: "first" });
    },
  );
  return (
    <Menu.Root
      controller={controller}
      onOpenChange={(open) => !open && props.onClose()}
      onOpenChangeComplete={(open) => {
        if (!open && isFocusLost()) props.finalFocus()?.focus();
      }}
    >
      <Menu.Content
        anchor={props.place.anchor}
        aria-label={props.place.label}
        finalFocus={() => props.finalFocus()}
      >
        <Show when={props.place.summaries.length > 1}>
          <Menu.RadioGroup
            aria-label={props.place.label}
            value={String(props.place.summary)}
            onValueChange={(at, { source, event }) =>
              props.place.summaries[Number(at)]!.act({ source, event })
            }
          >
            <For each={props.place.summaries}>
              {(summary, at) => (
                <Menu.RadioItem
                  value={String(at())}
                  label={summary.label}
                  disabled={summary.isDisabled ?? false}
                  closeOnSelect
                >
                  {summary.label}
                </Menu.RadioItem>
              )}
            </For>
          </Menu.RadioGroup>
          <Menu.Separator />
        </Show>
        <For each={props.place.choices}>
          {(choice) => (
            <Menu.Item
              disabled={choice.isDisabled ?? false}
              onSelect={(event, { source }) => choice.act({ source, event })}
            >
              {choice.label}
            </Menu.Item>
          )}
        </For>
      </Menu.Content>
    </Menu.Root>
  );
}

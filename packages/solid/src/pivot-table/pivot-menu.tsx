import type { ChangeOrigin } from "@culmen/core";
import { isFocusLost } from "@culmen/core/controls";
import type { PivotMenu as Steps, PivotStep } from "@culmen/core/engines/pivot";
import { createMenuController } from "@ui-sdk/solid/menu";
import { createEffect, For, Show } from "solid-js";
import { Menu } from "../menu/menu.tsx";

export interface PivotMenuProps {
  anchor: HTMLElement;
  menu: Steps;
  onStep: (step: PivotStep, origin: ChangeOrigin) => void;
  onClose: () => void;
  finalFocus: () => HTMLElement | null;
}

export function PivotMenu(props: PivotMenuProps) {
  const controller = createMenuController();
  createEffect(
    () => props.menu,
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
        anchor={props.anchor}
        aria-label={props.menu.label}
        finalFocus={() => props.finalFocus()}
      >
        <Show when={props.menu.summaries.length > 1}>
          <Menu.RadioGroup
            aria-label={props.menu.label}
            value={String(props.menu.summary)}
            onValueChange={(at, { source, event }) =>
              props.onStep(props.menu.summaries[Number(at)]!, { source, event })
            }
          >
            <For each={props.menu.summaries}>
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
        <For each={props.menu.steps}>
          {(step) => (
            <Menu.Item
              disabled={step.isDisabled ?? false}
              onSelect={(event, { source }) => props.onStep(step, { source, event })}
            >
              {step.label}
            </Menu.Item>
          )}
        </For>
      </Menu.Content>
    </Menu.Root>
  );
}

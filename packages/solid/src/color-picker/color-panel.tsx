import {
  ColorPicker as UiColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerEyeDropper,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
} from "@ui-sdk/solid/color-picker";
import { createPopoverController } from "@ui-sdk/solid/popover";
import { createEffect, For, Show } from "solid-js";
import { colorPickerMessages, type ChangeDetails } from "@culmen/core";
import { targetIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Popover } from "../popover/popover.tsx";

export interface ColorPanelProps {
  anchor: HTMLElement;
  open: boolean;
  onClose: () => void;
  value: string;
  alpha: boolean;
  presets: readonly string[];
  onValueChange: (value: string, details: ChangeDetails) => void;
}

export function ColorPanel(props: ColorPanelProps) {
  const { t } = useMessages(colorPickerMessages);
  const controller = createPopoverController();
  createEffect(
    () => props.open,
    (open) => {
      if (open) void controller.open();
      else controller.close();
    },
  );
  return (
    <Popover.Root
      controller={controller}
      onOpenChange={(open, { event, cancel }) => {
        if (open) return;
        if (event?.type !== "keydown" && props.anchor.contains(event?.target as Node | null))
          cancel();
        else props.onClose();
      }}
    >
      <Popover.Content
        class="culmen-color-picker__content"
        anchor={props.anchor}
        align="start"
        finalFocus={() => props.anchor}
        aria-label={t("colorPicker.open")}
      >
        <UiColorPicker
          class="culmen-color-picker__panel"
          aria-label={t("colorPicker.open")}
          format="hex"
          value={props.value}
          onValueChange={props.onValueChange}
        >
          <ColorPickerArea class="culmen-color-picker__area">
            <ColorPickerAreaThumb
              class="culmen-color-picker__thumb"
              aria-label={t("colorPicker.area")}
            />
          </ColorPickerArea>
          <div class="culmen-color-picker__sliders">
            <div class="culmen-color-picker__tracks">
              <ColorPickerSlider class="culmen-color-picker__slider" channel="hue">
                <ColorPickerSliderThumb
                  class="culmen-color-picker__thumb"
                  aria-label={t("colorPicker.hue")}
                />
              </ColorPickerSlider>
              <Show when={props.alpha}>
                <ColorPickerSlider class="culmen-color-picker__slider" channel="alpha">
                  <ColorPickerSliderThumb
                    class="culmen-color-picker__thumb"
                    aria-label={t("colorPicker.alpha")}
                  />
                </ColorPickerSlider>
              </Show>
            </div>
            <ColorPickerEyeDropper
              class="culmen-button culmen-color-picker__screen"
              data-variant="ghost"
              data-size="sm"
              aria-label={t("colorPicker.screen")}
            >
              <Icon icon={targetIcon} size="sm" decorative />
            </ColorPickerEyeDropper>
          </div>
          <Show when={props.presets.length > 0}>
            <ColorPickerSwatches
              class="culmen-color-picker__presets"
              aria-label={t("colorPicker.presets")}
            >
              <For each={props.presets}>
                {(preset) => (
                  <ColorPickerSwatchItem class="culmen-color-picker__preset" value={preset} />
                )}
              </For>
            </ColorPickerSwatches>
          </Show>
        </UiColorPicker>
      </Popover.Content>
    </Popover.Root>
  );
}

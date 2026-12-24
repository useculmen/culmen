"use client";

import { colorPickerMessages, type ChangeDetails } from "@culmen/core";
import { targetIcon } from "@culmen/icons";
import {
  ColorPicker as UiColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerEyeDropper,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
} from "@ui-sdk/react/color-picker";
import { createPopoverController } from "@ui-sdk/react/popover";
import { createContext, memo, use, useEffect, useMemo, useState, type ReactNode } from "react";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Popover } from "../popover/index.ts";
import type { ColorPanelProps, ColorPopupProps } from "./types.ts";

const Color = createContext<{
  value: string;
  onValueChange: (value: string, details: ChangeDetails) => void;
}>({ value: "", onValueChange: () => {} });

function Picker({ label, children }: { label: string; children: ReactNode }) {
  const { value, onValueChange } = use(Color);
  return (
    <UiColorPicker
      className="culmen-color-picker__panel"
      aria-label={label}
      format="hex"
      value={value}
      onValueChange={onValueChange}
    >
      {children}
    </UiColorPicker>
  );
}

const ColorPopup = memo(function ColorPopup({
  anchor,
  open,
  onOpenChange,
  alpha,
  presets,
}: ColorPopupProps) {
  const { t } = useMessages(colorPickerMessages);
  const [controller] = useState(() => createPopoverController());
  useEffect(() => {
    if (open) void controller.open();
    else controller.close();
  }, [controller, open]);
  return (
    <Popover.Root
      controller={controller}
      onOpenChange={(next, { event, cancel }) => {
        if (next) return;
        if (event?.type !== "keydown" && anchor.contains(event?.target as Node | null)) cancel();
        else onOpenChange(false);
      }}
    >
      <Popover.Content
        className="culmen-color-picker__content"
        anchor={anchor}
        align="start"
        finalFocus={() => anchor}
        aria-label={t("colorPicker.open")}
      >
        <Picker label={t("colorPicker.open")}>
          <ColorPickerArea className="culmen-color-picker__area">
            <ColorPickerAreaThumb
              className="culmen-color-picker__thumb"
              aria-label={t("colorPicker.area")}
            />
          </ColorPickerArea>
          <div className="culmen-color-picker__sliders">
            <div className="culmen-color-picker__tracks">
              <ColorPickerSlider className="culmen-color-picker__slider" channel="hue">
                <ColorPickerSliderThumb
                  className="culmen-color-picker__thumb"
                  aria-label={t("colorPicker.hue")}
                />
              </ColorPickerSlider>
              {alpha && (
                <ColorPickerSlider className="culmen-color-picker__slider" channel="alpha">
                  <ColorPickerSliderThumb
                    className="culmen-color-picker__thumb"
                    aria-label={t("colorPicker.alpha")}
                  />
                </ColorPickerSlider>
              )}
            </div>
            <ColorPickerEyeDropper
              className="culmen-button culmen-color-picker__screen"
              data-variant="ghost"
              data-size="sm"
              aria-label={t("colorPicker.screen")}
            >
              <Icon icon={targetIcon} size="sm" decorative />
            </ColorPickerEyeDropper>
          </div>
          {presets.length > 0 && (
            <ColorPickerSwatches
              className="culmen-color-picker__presets"
              aria-label={t("colorPicker.presets")}
            >
              {presets.map((preset, index) => (
                <ColorPickerSwatchItem
                  key={presets.indexOf(preset) === index ? preset : index}
                  className="culmen-color-picker__preset"
                  value={preset}
                />
              ))}
            </ColorPickerSwatches>
          )}
        </Picker>
      </Popover.Content>
    </Popover.Root>
  );
});

export function ColorPanel({ value, onValueChange, ...popup }: ColorPanelProps) {
  const color = useMemo(() => ({ value, onValueChange }), [value, onValueChange]);
  return (
    <Color value={color}>
      <ColorPopup {...popup} />
    </Color>
  );
}

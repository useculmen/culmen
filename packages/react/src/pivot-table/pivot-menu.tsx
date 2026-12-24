"use client";

import type { ChangeOrigin } from "@culmen/core";
import type { PivotMenu as Steps, PivotStep } from "@culmen/core/engines/pivot";
import { AnchoredMenu, type AnchoredMenuProps } from "../menu/anchored-menu.tsx";
import { Item, RadioGroup, RadioItem, Separator } from "../menu/menu.tsx";

export interface PivotMenuProps extends Pick<
  AnchoredMenuProps,
  "anchor" | "focus" | "onClose" | "finalFocus"
> {
  menu: Steps;
  onStep: (step: PivotStep, origin: ChangeOrigin) => void;
}

export function PivotMenu({ menu, onStep, ...rest }: PivotMenuProps) {
  const { label, summary, summaries, steps } = menu;
  return (
    <AnchoredMenu {...rest} aria-label={label}>
      {summaries.length > 1 && (
        <>
          <RadioGroup
            aria-label={label}
            value={String(summary)}
            onValueChange={(at, { source, event }) =>
              onStep(summaries[Number(at)]!, { source, event })
            }
          >
            {summaries.map((step, at) => (
              <RadioItem
                key={step.label}
                value={String(at)}
                label={step.label}
                disabled={step.isDisabled ?? false}
                closeOnSelect
              >
                {step.label}
              </RadioItem>
            ))}
          </RadioGroup>
          <Separator />
        </>
      )}
      {steps.map((step) => (
        <Item
          key={step.label}
          disabled={step.isDisabled ?? false}
          onSelect={(event, { source }) => onStep(step, { source, event })}
        >
          {step.label}
        </Item>
      ))}
    </AnchoredMenu>
  );
}

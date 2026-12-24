"use client";

import { createChange, pivotTableMessages, type ChangeOrigin } from "@culmen/core";
import {
  addableFields,
  pivotAddMenu,
  pivotFieldMenu,
  pivotItems,
  type PivotField,
  type PivotLayout,
  type PivotMenu,
  type PivotPlace,
  type PivotStep,
  type PivotZone,
} from "@culmen/core/engines/pivot";
import { addIcon, chevronsUpDownIcon } from "@culmen/icons";
import { memo, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { useFocusReturn } from "../focus-return.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { PivotTableProps } from "./types.ts";

const loadMenu = () => import("./pivot-menu.tsx");

type LoadedMenu = Awaited<ReturnType<typeof loadMenu>>;

const zones = ["rows", "columns", "measures"] as const;

const buttonAt = (root: HTMLElement, { zone, at }: PivotPlace) => {
  const list = root.querySelector(`[data-zone="${zone}"]`);
  const buttons = list?.querySelectorAll<HTMLElement>(".culmen-pivot-table__field") ?? [];
  return (
    buttons[Math.min(at, buttons.length - 1)] ??
    list?.querySelector<HTMLElement>(".culmen-pivot-table__add") ??
    null
  );
};

interface FieldButtonProps extends PivotPlace {
  label: string;
  isOpen: boolean;
  onOpen: (zone: PivotZone, at: number, anchor: HTMLElement) => void;
}

const FieldButton = memo(function FieldButton({
  zone,
  at,
  label,
  isOpen,
  onOpen,
}: FieldButtonProps) {
  return (
    <li className="culmen-pivot-table__item">
      <Button
        className="culmen-pivot-table__field"
        variant="outline"
        size="sm"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={(event) => onOpen(zone, at, event.currentTarget)}
      >
        {label}
      </Button>
    </li>
  );
});

export interface PivotFieldsProps {
  layout: PivotLayout;
  fields: readonly PivotField[];
  hasGroups: boolean;
  isAllClosed: boolean;
  onLayoutChange: NonNullable<PivotTableProps["onLayoutChange"]>;
  onFold: (event: MouseEvent) => void;
  onSaid: (said: string) => void;
}

export function PivotFields({
  layout,
  fields,
  hasGroups,
  isAllClosed,
  onLayoutChange,
  onFold,
  onSaid,
}: PivotFieldsProps) {
  const { t } = useMessages(pivotTableMessages);
  const root = useRef<HTMLDivElement>(null);
  const place = useRef<PivotPlace>(null);
  const nearest = useRef<HTMLElement>(null);
  const [Loaded, setLoaded] = useState<LoadedMenu>();
  const [menu, setMenu] = useState<PivotMenu & { anchor: HTMLElement; isOpen: boolean }>();
  useLayoutEffect(() => {
    nearest.current =
      (place.current && buttonAt(root.current!, place.current)) ??
      root.current!.querySelector<HTMLElement>("button");
  });
  const focus = useFocusReturn(root, JSON.stringify(layout), nearest);

  const close = () => setMenu((last) => last && { ...last, isOpen: false });
  const load = () => {
    loadMenu().then(setLoaded, close);
  };
  const open = (next: PivotMenu, anchor: HTMLElement) => {
    place.current = null;
    setMenu({ ...next, anchor, isOpen: true });
    load();
  };
  const openField = (zone: PivotZone, at: number, anchor: HTMLElement) =>
    open(pivotFieldMenu(layout, fields, { zone, at }, t), anchor);
  const change = (step: PivotStep, origin: ChangeOrigin) => {
    const details = createChange(step.reason, origin);
    flushSync(() => {
      onLayoutChange(step.layout, details);
      if (details.canceled) return;
      place.current = step.place;
      onSaid(step.said);
    });
  };
  const isOpenAt = (zone: PivotZone, at: number) =>
    menu?.isOpen === true && menu.zone === zone && menu.at === at;

  return (
    <>
      <div
        ref={root}
        className="culmen-pivot-table__fields"
        role="group"
        aria-label={t("pivotTable.fields")}
        onPointerEnter={load}
        onFocus={(event) => {
          focus.enter(event);
          load();
        }}
        onBlur={focus.leave}
      >
        {zones.map((zone) => {
          const name = t(`pivotTable.${zone}`);
          return (
            <div key={zone} className="culmen-pivot-table__zone" data-zone={zone}>
              <span className="culmen-pivot-table__zone-label">{name}</span>
              <ul className="culmen-pivot-table__list" role="list" aria-label={name}>
                {pivotItems(layout, fields, zone, t).map((label, at) => (
                  <FieldButton
                    key={at}
                    zone={zone}
                    at={at}
                    label={label}
                    isOpen={isOpenAt(zone, at)}
                    onOpen={openField}
                  />
                ))}
              </ul>
              {addableFields(layout, fields, zone).length > 0 && (
                <IconButton
                  className="culmen-pivot-table__add"
                  icon={addIcon}
                  size="sm"
                  aria-label={t("pivotTable.add", { zone: name })}
                  aria-haspopup="menu"
                  aria-expanded={isOpenAt(zone, -1)}
                  onClick={(event) =>
                    open(pivotAddMenu(layout, fields, zone, t), event.currentTarget)
                  }
                />
              )}
              {zone === "rows" && hasGroups && (
                <IconButton
                  className="culmen-pivot-table__fold"
                  icon={chevronsUpDownIcon}
                  size="sm"
                  aria-label={t(isAllClosed ? "pivotTable.openAll" : "pivotTable.closeAll")}
                  onClick={onFold}
                />
              )}
            </div>
          );
        })}
      </div>
      {Loaded && menu && (
        <Loaded.PivotMenu
          anchor={menu.anchor}
          focus={menu.isOpen ? "first" : null}
          menu={menu}
          onStep={change}
          onClose={close}
          finalFocus={() => (place.current ? buttonAt(root.current!, place.current) : menu.anchor)}
        />
      )}
    </>
  );
}

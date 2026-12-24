"use client";

import { scopeSwitcherMessages, type ChangeDetails } from "@culmen/core";
import { useMemo, useRef, useState } from "react";
import { classes } from "../classes.ts";
import { useLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import { ScopeLabel } from "./scope-label.tsx";
import type { ScopeSwitcherProps } from "./types.ts";

const loadList = () => import("./scope-list.tsx");

export function ScopeSwitcher({
  size = "md",
  compact = false,
  disabled = false,
  className,
  label,
  scopes,
  value: givenValue,
  defaultValue = null,
  onValueChange,
  createLabel,
  onCreate,
  onPointerEnter,
  onFocus,
  onBlur,
  onClick,
  onKeyDown,
  ref,
  ...rest
}: ScopeSwitcherProps) {
  const { t } = useMessages(scopeSwitcherMessages);
  const [own, setOwn] = useState(defaultValue);
  const button = useRef<HTMLButtonElement>(null);
  const attach = useMemo(() => mergeRefs(button, ref), [ref]);
  const { open, loaded, close, trigger } = useLazyMenu(button, loadList);
  const value = givenValue === undefined ? own : givenValue;
  const current = scopes.find((scope) => scope.value === value);
  const pick = (next: string, details: ChangeDetails) => {
    onValueChange?.(next, details);
    if (!details.canceled) setOwn(next);
  };
  return (
    <>
      <button
        {...rest}
        ref={attach}
        className={classes("culmen-scope-switcher", className)}
        type="button"
        disabled={disabled}
        data-size={size}
        data-compact={compact ? "" : undefined}
        aria-haspopup="listbox"
        aria-expanded={trigger["aria-expanded"]}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          trigger.onPointerEnter();
        }}
        onFocus={(event) => {
          onFocus?.(event);
          trigger.onFocus();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          trigger.onBlur();
        }}
        onClick={(event) => {
          onClick?.(event);
          trigger.onClick(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          trigger.onKeyDown(event);
        }}
      >
        <span className="culmen-scope-switcher__label">{t("scopeSwitcher.label", { label })}</span>
        {current ? (
          <ScopeLabel {...current} />
        ) : (
          <span className="culmen-scope-switcher__text">
            <span className="culmen-scope-switcher__name">{t("scopeSwitcher.choose")}</span>
          </span>
        )}
      </button>
      {loaded && (
        <loaded.ScopeList
          anchor={loaded.anchor}
          label={label}
          scopes={scopes}
          current={current?.value ?? null}
          createLabel={createLabel}
          open={open !== null}
          onClose={close}
          onPick={pick}
          onCreate={onCreate}
        />
      )}
    </>
  );
}

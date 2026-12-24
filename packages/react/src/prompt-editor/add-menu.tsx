"use client";

import { promptEditorMessages } from "@culmen/core";
import { addIcon } from "@culmen/icons";
import { useRef } from "react";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import type { AddListProps } from "./add-list.tsx";

export interface AddMenuProps extends Pick<
  AddListProps,
  "tools" | "active" | "attachLabel" | "onAttach" | "onToggle"
> {
  disabled: boolean;
}

const loadAddList = () => import("./add-list.tsx");

export function AddMenu({ disabled, ...list }: AddMenuProps) {
  const { t } = useMessages(promptEditorMessages);
  const button = useRef<HTMLButtonElement>(null);
  const { open, loaded, close, trigger } = useLazyMenu(button, loadAddList);
  return (
    <>
      <IconButton
        {...trigger}
        ref={button}
        className="culmen-prompt-editor__add"
        icon={addIcon}
        aria-label={t("promptEditor.add")}
        aria-haspopup="menu"
        disabled={disabled}
      />
      {loaded && (
        <loaded.AddList
          {...list}
          anchor={loaded.anchor}
          label={t("promptEditor.add")}
          focus={open}
          onClose={close}
        />
      )}
    </>
  );
}

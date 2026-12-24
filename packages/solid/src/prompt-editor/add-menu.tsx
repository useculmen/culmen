import { Show } from "solid-js";
import { promptEditorMessages } from "@culmen/core";
import { addIcon } from "@culmen/icons";
import { IconButton } from "../icon-button/icon-button.tsx";
import { createLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import type { AddListProps } from "./add-list.tsx";

export interface AddMenuProps extends Pick<
  AddListProps,
  "tools" | "active" | "attachLabel" | "onAttach" | "onToggle"
> {
  disabled: boolean;
}

export function AddMenu(props: AddMenuProps) {
  const { t } = useMessages(promptEditorMessages);
  const menu = createLazyMenu(() => import("./add-list.tsx"));
  let button!: HTMLButtonElement;
  return (
    <>
      <IconButton
        {...menu.trigger}
        ref={(element: HTMLButtonElement) => {
          button = element;
        }}
        class="culmen-prompt-editor__add"
        icon={addIcon}
        aria-label={t("promptEditor.add")}
        disabled={props.disabled}
      />
      <Show when={menu.loaded()} keyed>
        {({ AddList }) => (
          <AddList
            {...props}
            anchor={button}
            label={t("promptEditor.add")}
            open={menu.open()}
            onClose={menu.close}
          />
        )}
      </Show>
    </>
  );
}

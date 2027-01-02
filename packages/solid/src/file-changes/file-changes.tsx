import { createUniqueId, For, omit, Show } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { fileChangesMessages, type FileChange } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";

export interface FileChangesProps extends Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "children" | "title" | "onSelect"
> {
  files: readonly FileChange[];
  title?: string | undefined;
  onSelect?: (file: FileChange) => void;
}

export function FileChanges(props: FileChangesProps) {
  const { t } = useMessages(fileChangesMessages);
  const rest = omit(props, "files", "title", "onSelect", "class");
  const titleId = createUniqueId();
  return (
    <section {...rest} class={["culmen-file-changes", props.class]} aria-labelledby={titleId}>
      <p class="culmen-file-changes__title" id={titleId}>
        {props.title ?? t("fileChanges.summary", { count: props.files.length })}
      </p>
      <ul class="culmen-file-changes__files">
        <For each={props.files} keyed={({ path }) => path}>
          {(file) => (
            <li class="culmen-file-changes__file" data-status={file().status}>
              <Dynamic
                component={props.onSelect ? "button" : "span"}
                class="culmen-file-changes__path"
                translate="no"
                type={props.onSelect ? "button" : undefined}
                onClick={() => props.onSelect?.(file())}
              >
                {file().path}
              </Dynamic>
              <span class="culmen-file-changes__status">{t(`fileChanges.${file().status}`)}</span>
              <span class="culmen-file-changes__stats">
                <Show when={file().additions}>
                  <span class="culmen-file-changes__added">+{file().additions}</span>
                </Show>
                <Show when={file().deletions}>
                  <span class="culmen-file-changes__removed">−{file().deletions}</span>
                </Show>
              </span>
            </li>
          )}
        </For>
      </ul>
    </section>
  );
}

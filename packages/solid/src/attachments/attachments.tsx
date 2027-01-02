import { createEffect, createSignal, createUniqueId, For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  attachmentsMessages,
  formatFileSize,
  type Attachment,
  type ChangeDetails,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/attachments";
import { closeIcon, fileTypeIcon, textFieldIcon } from "@culmen/icons";
import { changeFrom } from "../change.ts";
import { FilePreview } from "../file-preview/file-preview.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";

type AttachmentsSpecProps = SpecProps<typeof spec>;

export interface AttachmentsProps
  extends
    AttachmentsSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof AttachmentsSpecProps | "children"> {
  attachments: readonly Attachment[];
  onOpen?: ((id: string) => void) | undefined;
  showText?: ((attachment: Attachment) => ((event: MouseEvent) => void) | undefined) | undefined;
  onRemove?: ((id: string, details: ChangeDetails<"remove-press">) => void) | undefined;
  label?: string | undefined;
  removeLabel?: ((name: string) => string) | undefined;
}

export function Attachments(props: AttachmentsProps) {
  const { locale, t } = useMessages(attachmentsMessages);
  const merged = merge({ disabled: false } as const, props);
  const rest = omit(
    merged,
    "attachments",
    "onOpen",
    "onRemove",
    "showText",
    "label",
    "removeLabel",
    "disabled",
    "class",
  );
  const [announcement, setAnnouncement] = createSignal<readonly string[]>();
  let list: HTMLUListElement | undefined;
  let uploading = new Set<string>();
  let removing: { id: string; neighbors: (string | undefined)[] } | undefined;

  const outcome = (attachment: Attachment) =>
    attachment.status === "failed"
      ? attachment.error
        ? t("attachments.failed", { name: attachment.name, reason: attachment.error })
        : t("attachments.failedWithoutReason", { name: attachment.name })
      : t("attachments.uploaded", { name: attachment.name });

  const meta = (attachment: Attachment) => {
    if (attachment.status === "failed") return attachment.error || t("attachments.error");
    if (attachment.status !== "uploading") return formatFileSize(attachment.size, locale());
    if (attachment.progress === undefined) return t("attachments.uploadingIndeterminate");
    const percent = new Intl.NumberFormat(locale(), { style: "percent" });
    return t("attachments.uploading", { percent: percent.format(attachment.progress) });
  };

  createEffect(
    () =>
      merged.attachments.map((attachment) => ({
        id: attachment.id,
        uploading: attachment.status === "uploading",
        outcome: outcome(attachment),
      })),
    (current) => {
      const finished = current.filter(
        (attachment) => !attachment.uploading && uploading.has(attachment.id),
      );
      uploading = new Set(
        current.filter((attachment) => attachment.uploading).map((attachment) => attachment.id),
      );
      if (finished.length > 0) setAnnouncement(finished.map((attachment) => attachment.outcome));
    },
  );

  createEffect(
    () => merged.attachments.map((attachment) => attachment.id),
    (ids) => {
      if (!removing || ids.includes(removing.id)) return;
      const target = removing.neighbors.find((id) => id !== undefined && ids.includes(id));
      removing = undefined;
      if (target === undefined) return;
      const buttons = list?.querySelectorAll<HTMLButtonElement>(".culmen-attachments__remove");
      buttons?.[ids.indexOf(target)]?.focus();
    },
  );

  const remove = (id: string, event: MouseEvent) => {
    const ids = merged.attachments.map((attachment) => attachment.id);
    const index = ids.indexOf(id);
    removing = { id, neighbors: [ids[index + 1], ids[index - 1]] };
    const details = changeFrom("remove-press", event);
    merged.onRemove?.(id, details);
    if (details.canceled) removing = undefined;
  };

  return (
    <div {...rest} class={["culmen-attachments", merged.class]}>
      <Show when={merged.attachments.length > 0}>
        <ul
          ref={list}
          class="culmen-attachments__list"
          role="list"
          aria-label={merged.label ?? t("attachments.label")}
        >
          <For each={merged.attachments} keyed={(attachment) => attachment.id}>
            {(attachment) => {
              const nameId = createUniqueId();
              return (
                <li class="culmen-attachments__item" data-status={attachment().status ?? "done"}>
                  <Show
                    when={attachment().preview}
                    fallback={<Icon icon={fileTypeIcon(attachment().name)} size="lg" decorative />}
                  >
                    {(preview) => <FilePreview fileName={attachment().name} src={preview()} />}
                  </Show>
                  <span class="culmen-attachments__name" id={nameId}>
                    <Show
                      when={merged.onOpen && (attachment().status ?? "done") === "done"}
                      fallback={attachment().name}
                    >
                      <button
                        class="culmen-attachments__open"
                        type="button"
                        aria-label={t("attachments.open", { name: attachment().name })}
                        disabled={merged.disabled}
                        onClick={() => merged.onOpen?.(attachment().id)}
                      >
                        {attachment().name}
                      </button>
                    </Show>
                  </span>
                  <span class="culmen-attachments__meta">{meta(attachment())}</span>
                  <Show when={attachment().status === "uploading"}>
                    <progress
                      class="culmen-attachments__progress"
                      aria-labelledby={nameId}
                      value={attachment().progress}
                    />
                  </Show>
                  <Show when={merged.showText?.(attachment())}>
                    {(show) => (
                      <IconButton
                        class="culmen-attachments__show-text"
                        icon={textFieldIcon}
                        size="sm"
                        tooltip={t("attachments.showText")}
                        aria-label={t("attachments.showTextOf", { name: attachment().name })}
                        disabled={merged.disabled}
                        onClick={(event) => show()(event)}
                      />
                    )}
                  </Show>
                  <Show when={merged.onRemove}>
                    <IconButton
                      class="culmen-attachments__remove"
                      icon={closeIcon}
                      size="sm"
                      aria-label={
                        merged.removeLabel?.(attachment().name) ??
                        t("attachments.remove", { name: attachment().name })
                      }
                      disabled={merged.disabled}
                      onClick={(event) => remove(attachment().id, event)}
                    />
                  </Show>
                </li>
              );
            }}
          </For>
        </ul>
      </Show>
      <LiveRegion>
        <Show when={announcement()} keyed>
          {(messages) => <For each={messages}>{(message) => <p>{message}</p>}</For>}
        </Show>
      </LiveRegion>
    </div>
  );
}

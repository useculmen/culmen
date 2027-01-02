"use client";

import { attachmentsMessages, formatFileSize, type Attachment } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { closeIcon, fileTypeIcon, textFieldIcon } from "@culmen/icons";
import { Fragment, useId, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { classes } from "../classes.ts";
import { FilePreview } from "../file-preview/file-preview.tsx";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { AttachmentsProps } from "./types.ts";

export function Attachments({
  disabled = false,
  attachments,
  onOpen,
  showText,
  onRemove,
  label,
  removeLabel,
  className,
  ...rest
}: AttachmentsProps) {
  const { locale, t } = useMessages(attachmentsMessages);
  const id = useId();
  const [announcement, setAnnouncement] = useState<{ count: number; outcomes: string[] }>();
  const list = useRef<HTMLUListElement>(null);
  const uploading = useRef<ReadonlySet<string>>(new Set());
  const removing = useRef<{ id: string; neighbors: (string | undefined)[] }>(undefined);

  const meta = ({ size, status, error, progress }: Attachment) => {
    if (status === "failed") return error || t("attachments.error");
    if (status !== "uploading") return formatFileSize(size, locale);
    if (progress === undefined) return t("attachments.uploadingIndeterminate");
    const percent = new Intl.NumberFormat(locale, { style: "percent" });
    return t("attachments.uploading", { percent: percent.format(progress) });
  };

  useLayoutEffect(() => {
    const isUploading = ({ status }: Attachment) => status === "uploading";
    const outcomes = attachments
      .filter((attachment) => !isUploading(attachment) && uploading.current.has(attachment.id))
      .map(({ name, status, error }) => {
        if (status !== "failed") return t("attachments.uploaded", { name });
        return error
          ? t("attachments.failed", { name, reason: error })
          : t("attachments.failedWithoutReason", { name });
      });
    uploading.current = new Set(attachments.filter(isUploading).map((attachment) => attachment.id));
    if (outcomes.length > 0)
      setAnnouncement((last) => ({ count: (last?.count ?? 0) + 1, outcomes }));
  }, [attachments, t]);

  useLayoutEffect(() => {
    const ids = attachments.map((attachment) => attachment.id);
    if (!removing.current || ids.includes(removing.current.id)) return;
    const target = removing.current.neighbors.find((near) => near && ids.includes(near));
    removing.current = undefined;
    if (target === undefined) return;
    const buttons = list.current?.querySelectorAll<HTMLElement>(".culmen-attachments__remove");
    buttons?.[ids.indexOf(target)]?.focus();
  }, [attachments]);

  const remove = (index: number, event: MouseEvent) => {
    const removed = attachments[index]!.id;
    removing.current = {
      id: removed,
      neighbors: [attachments[index + 1]?.id, attachments[index - 1]?.id],
    };
    const details = changeFrom("remove-press", event.nativeEvent);
    onRemove?.(removed, details);
    if (details.canceled) removing.current = undefined;
  };

  return (
    <div {...rest} className={classes("culmen-attachments", className)}>
      {attachments.length > 0 && (
        <ul
          ref={list}
          className="culmen-attachments__list"
          role="list"
          aria-label={label ?? t("attachments.label")}
        >
          {attachments.map((attachment, index) => {
            const { name, preview, progress, status = "done" } = attachment;
            const nameId = `${id}-${index}`;
            const show = showText?.(attachment);
            return (
              <li key={attachment.id} className="culmen-attachments__item" data-status={status}>
                {preview ? (
                  <FilePreview fileName={name} src={preview} />
                ) : (
                  <Icon icon={fileTypeIcon(name)} size="lg" decorative />
                )}
                <span className="culmen-attachments__name" id={nameId}>
                  {onOpen && status === "done" ? (
                    <button
                      className="culmen-attachments__open"
                      type="button"
                      aria-label={t("attachments.open", { name })}
                      disabled={disabled}
                      onClick={() => onOpen(attachment.id)}
                    >
                      {name}
                    </button>
                  ) : (
                    name
                  )}
                </span>
                <span className="culmen-attachments__meta">{meta(attachment)}</span>
                {status === "uploading" && (
                  <progress
                    className="culmen-attachments__progress"
                    aria-labelledby={nameId}
                    value={progress}
                  />
                )}
                {show && (
                  <IconButton
                    className="culmen-attachments__show-text"
                    icon={textFieldIcon}
                    size="sm"
                    tooltip={t("attachments.showText")}
                    aria-label={t("attachments.showTextOf", { name })}
                    disabled={disabled}
                    onClick={(event) => show(event.nativeEvent)}
                  />
                )}
                {onRemove && (
                  <IconButton
                    className="culmen-attachments__remove"
                    icon={closeIcon}
                    size="sm"
                    aria-label={removeLabel?.(name) ?? t("attachments.remove", { name })}
                    disabled={disabled}
                    onClick={(event) => remove(index, event)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      <LiveRegion>
        {announcement && (
          <Fragment key={announcement.count}>
            {announcement.outcomes.map((text, index) => (
              <p key={index}>{text}</p>
            ))}
          </Fragment>
        )}
      </LiveRegion>
    </div>
  );
}

"use client";

import { exportMessages, type ChangeDetails } from "@culmen/core";
import {
  changeFrom,
  createExportControl,
  type ExportControlView,
  type ExportSettings,
} from "@culmen/core/controls";
import type { ExportFormat, ExportRequest, ExportTable } from "@culmen/core/engines/export";
import { closeIcon, downloadIcon } from "@culmen/icons";
import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { Button } from "./button/button.tsx";
import { IconButton } from "./icon-button/icon-button.tsx";
import { useLazyMenu } from "./lazy-menu.ts";
import { useMessages } from "./locale/locale.tsx";

const loadExportMenu = () => import("./export-menu.tsx");

export interface ExportControlProps {
  block: "culmen-data-table" | "culmen-data-grid";
  formats: readonly ExportFormat[];
  selected: number | null;
  limit?: number | undefined;
  request: (format: ExportFormat, rows: ExportRequest["rows"]) => ExportRequest;
  table: (request: ExportRequest) => ExportTable | Promise<ExportTable>;
  onExport?: ((request: ExportRequest, details: ChangeDetails) => void) | undefined;
  say: (text: string) => void;
}

const createSession = (onChange: (view: ExportControlView) => void) => {
  let settings: ExportSettings;
  return {
    give: (next: ExportSettings) => {
      settings = next;
    },
    control: createExportControl(() => settings, onChange),
  };
};

export function ExportControl({
  block,
  formats,
  selected: given,
  limit,
  request,
  table,
  onExport,
  say,
}: ExportControlProps) {
  const { t } = useMessages(exportMessages);
  const [{ isRunning, notice }, setView] = useState<ExportControlView>({
    isRunning: false,
    notice: null,
  });
  const [{ control, give }] = useState(() => createSession(setView));
  useLayoutEffect(() => give({ t, limit, request, table, onExport, say }));
  useLayoutEffect(() => control.stop, [control]);

  const button = useRef<HTMLButtonElement>(null);
  const { open, loaded, close, trigger } = useLazyMenu(button, loadExportMenu);
  const selected = given || null;
  const isDirect = formats.length === 1 && selected === null;
  const prepare = () => {
    control.load();
    if (!isDirect) trigger.onPointerEnter();
  };
  const press = (format: ExportFormat, rows: ExportRequest["rows"], event: Event) =>
    control.start(format, rows, changeFrom("export-press", event));
  const returnFocus = useCallback(
    (left: HTMLButtonElement) => () => {
      if (document.activeElement !== left) return;
      queueMicrotask(() => {
        if (document.activeElement === document.body) button.current?.focus();
      });
    },
    [],
  );

  return (
    <>
      <Button
        ref={button}
        className={`${block}__export`}
        variant="outline"
        size="sm"
        startIcon={downloadIcon}
        loading={isRunning}
        aria-haspopup={isDirect ? undefined : "menu"}
        aria-expanded={isDirect ? undefined : trigger["aria-expanded"]}
        onPointerEnter={prepare}
        onFocus={prepare}
        onBlur={trigger.onBlur}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          if (isDirect) press(formats[0]!, "all", event.nativeEvent);
          else trigger.onClick(event);
        }}
        onKeyDown={(event) => {
          if (!isDirect && !isRunning) trigger.onKeyDown(event);
        }}
      >
        {t("export.export")}
      </Button>
      {loaded && (
        <loaded.ExportMenu
          anchor={loaded.anchor}
          focus={open}
          onClose={close}
          label={t("export.export")}
          allRows={t("export.allRows")}
          selectedRows={selected === null ? null : t("export.selectedRows", { count: selected })}
          formats={formats.map((format) => ({ format, label: t(`export.${format}`) }))}
          onChoose={press}
        />
      )}
      {notice && (
        <div className={`${block}__export-status`} data-status={notice.status}>
          <span>{notice.text}</span>
          {notice.status === "running" && (
            <Button
              ref={returnFocus}
              className={`${block}__export-cancel`}
              variant="ghost"
              size="sm"
              onClick={control.cancel}
            >
              {t("export.cancel")}
            </Button>
          )}
          {(notice.retry === "all" || (notice.retry === "selected" && selected !== null)) && (
            <Button
              ref={returnFocus}
              variant="ghost"
              size="sm"
              onClick={({ nativeEvent }) => control.retry(changeFrom("export-press", nativeEvent))}
            >
              {t("export.retry")}
            </Button>
          )}
          {notice.status !== "running" && (
            <IconButton
              ref={returnFocus}
              icon={closeIcon}
              variant="ghost"
              size="sm"
              aria-label={t("export.dismiss")}
              onClick={control.dismiss}
            />
          )}
        </div>
      )}
    </>
  );
}

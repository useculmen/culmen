import { exportMessages, type ChangeDetails } from "@culmen/core";
import {
  createExportControl,
  type ExportControlView,
  type ExportSettings,
} from "@culmen/core/controls";
import type { ExportFormat, ExportRequest, ExportTable } from "@culmen/core/engines/export";
import { closeIcon, downloadIcon, type IconSource } from "@culmen/icons";
import { createSignal, onCleanup, Show } from "solid-js";
import { Button } from "./button/button.tsx";
import { changeFrom } from "./change.ts";
import { IconButton } from "./icon-button/icon-button.tsx";
import { createLazyMenu } from "./lazy-menu.ts";
import { useMessages } from "./locale/locale.tsx";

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

interface NoticeButtonProps {
  class?: string;
  label: string;
  icon?: IconSource;
  home: HTMLElement;
  onClick: (event: MouseEvent) => void;
}

function NoticeButton(props: NoticeButtonProps) {
  let button!: HTMLButtonElement;
  const look = {
    ref: (element: HTMLButtonElement) => (button = element),
    variant: "ghost",
    size: "sm",
    onClick: (event: MouseEvent) => props.onClick(event),
  } as const;
  onCleanup(() => {
    if (document.activeElement !== button) return;
    queueMicrotask(() => {
      if (document.activeElement === document.body) props.home.focus();
    });
  });
  return (
    <Show
      when={props.icon}
      fallback={
        <Button {...look} class={props.class}>
          {props.label}
        </Button>
      }
    >
      {(icon) => <IconButton {...look} icon={icon()} aria-label={props.label} />}
    </Show>
  );
}

export function ExportControl(props: ExportControlProps) {
  const { t } = useMessages(exportMessages);
  const [view, setView] = createSignal<ExportControlView>({ isRunning: false, notice: null });
  const settings: ExportSettings = {
    t,
    get limit() {
      return props.limit;
    },
    request: (format, rows) => props.request(format, rows),
    table: (request) => props.table(request),
    onExport: (request, details) => props.onExport?.(request, details),
    say: (text) => props.say(text),
  };
  const control = createExportControl(() => settings, setView);
  onCleanup(control.stop);

  let button!: HTMLButtonElement;
  const menu = createLazyMenu(() => import("./export-menu.tsx"));
  const selected = () => props.selected || null;
  const isDirect = () => props.formats.length === 1 && selected() === null;
  const prepare = () => {
    control.load();
    if (!isDirect()) menu.trigger.onPointerEnter();
  };
  const press = (format: ExportFormat, rows: ExportRequest["rows"], event: Event) =>
    control.start(format, rows, changeFrom("export-press", event));
  const notice = () => view().notice;
  const canRetry = () => {
    const rows = notice()?.retry;
    return rows === "all" || (rows === "selected" && selected() !== null);
  };

  return (
    <>
      <Button
        ref={(element: HTMLButtonElement) => (button = element)}
        class={`${props.block}__export`}
        variant="outline"
        size="sm"
        startIcon={downloadIcon}
        loading={view().isRunning}
        aria-haspopup={isDirect() ? undefined : "menu"}
        aria-expanded={isDirect() ? undefined : menu.trigger["aria-expanded"]}
        onPointerEnter={prepare}
        onFocusIn={prepare}
        onFocusOut={menu.trigger.onFocusOut}
        onClick={(event) => {
          if (isDirect()) press(props.formats[0]!, "all", event);
          else menu.trigger.onClick(event);
        }}
        onKeyDown={(event) => {
          if (!isDirect() && !view().isRunning) menu.trigger.onKeyDown(event);
        }}
      >
        {t("export.export")}
      </Button>
      <Show when={menu.loaded()} keyed>
        {({ ExportMenu }) => (
          <ExportMenu
            anchor={button}
            open={menu.open()}
            onClose={menu.close}
            label={t("export.export")}
            allRows={t("export.allRows")}
            selectedRows={
              selected() === null ? null : t("export.selectedRows", { count: selected()! })
            }
            formats={props.formats.map((format) => ({ format, label: t(`export.${format}`) }))}
            onChoose={press}
          />
        )}
      </Show>
      <Show when={notice()}>
        {(shown) => (
          <div class={`${props.block}__export-status`} data-status={shown().status}>
            <span>{shown().text}</span>
            <Show when={shown().status === "running"}>
              <NoticeButton
                class={`${props.block}__export-cancel`}
                label={t("export.cancel")}
                home={button}
                onClick={control.cancel}
              />
            </Show>
            <Show when={canRetry()}>
              <NoticeButton
                label={t("export.retry")}
                home={button}
                onClick={(event) => control.retry(changeFrom("export-press", event))}
              />
            </Show>
            <Show when={shown().status !== "running"}>
              <NoticeButton
                label={t("export.dismiss")}
                icon={closeIcon}
                home={button}
                onClick={control.dismiss}
              />
            </Show>
          </div>
        )}
      </Show>
    </>
  );
}

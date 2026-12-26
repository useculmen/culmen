import type { ChangeDetails } from "./change.ts";
import type {
  ExportFormat,
  ExportRequest,
  ExportResult,
  ExportRun,
  ExportTable,
} from "./engines/export/index.ts";
import type { exportMessages } from "./messages/export.ts";
import type { TranslateGroup } from "./translate.ts";

export interface ExportSettings {
  t: TranslateGroup<typeof exportMessages>;
  limit?: number | undefined;
  request: (format: ExportFormat, rows: ExportRequest["rows"]) => ExportRequest;
  table: (request: ExportRequest) => ExportTable | Promise<ExportTable>;
  onExport?: ((request: ExportRequest, details: ChangeDetails) => void) | undefined;
  say: (text: string) => void;
}

export interface ExportNotice {
  status: "running" | "done" | "failed";
  text: string;
  retry: ExportRequest["rows"] | null;
}

export interface ExportControlView {
  isRunning: boolean;
  notice: ExportNotice | null;
}

const idle: ExportControlView = { isRunning: false, notice: null };

const noticeDelay = 400;

const loadEngine = () => import("./engines/export/index.ts");

export function createExportControl(
  given: () => ExportSettings,
  onChange: (view: ExportControlView) => void,
) {
  let turn = 0;
  let isRunning = false;
  let stopRun: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last: Pick<ExportRequest, "format" | "rows"> | undefined;

  const show = (view: ExportControlView) => {
    isRunning = view.isRunning;
    onChange(view);
  };

  const halt = () => {
    turn += 1;
    clearTimeout(timer);
    stopRun?.();
    stopRun = undefined;
  };

  const stop = () => {
    halt();
    if (isRunning) show(idle);
  };

  const finish = (text: string, notice: ExportNotice | null) => {
    halt();
    show({ isRunning: false, notice });
    given().say(text);
  };

  const fail = (text: string, retry: ExportNotice["retry"]) =>
    finish(text, { status: "failed", text, retry });

  const settle = (result: ExportResult, isTotalKnown: boolean) => {
    const { t } = given();
    if (result.status === "canceled") finish(t("export.canceled"), null);
    else if (result.status === "done") {
      const text = t("export.done", { count: result.rows });
      if (result.cutCells === 0) return finish(text, null);
      const cut = t("export.cut", { count: result.cutCells });
      finish(`${text}. ${cut}`, { status: "done", text: cut, retry: null });
    } else if (result.reason === "read") {
      reportError(result.cause);
      fail(t("export.failed"), last!.rows);
    } else if (isTotalKnown)
      fail(t("export.tooMany", { count: result.rows, limit: result.limit }), null);
    else fail(t("export.moreThanLimit", { limit: result.limit }), null);
  };

  const progressText = ({ done, total }: Pick<ExportRun, "done" | "total">) => {
    const { t } = given();
    if (done === 0) return t("export.running");
    return total === null
      ? t("export.rowsRead", { count: done })
      : t("export.progress", { done, total });
  };

  const run = async (request: ExportRequest) => {
    const mine = turn;
    let progress: Pick<ExportRun, "done" | "total"> = { done: 0, total: null };
    let isSlow = false;
    const showProgress = () => {
      if (!isSlow) return;
      const text = progressText(progress);
      show({ isRunning: true, notice: { status: "running", text, retry: null } });
    };
    timer = setTimeout(() => {
      isSlow = true;
      showProgress();
    }, noticeDelay);
    try {
      const { limit, table: tableOf } = given();
      const [{ createExportRun, saveFile }, table] = await Promise.all([
        loadEngine(),
        tableOf(request),
      ]);
      if (mine !== turn) return;
      const { start, cancel } = createExportRun((state) => {
        if (mine !== turn) return;
        progress = state;
        const { result } = state;
        if (!result) return showProgress();
        if (result.status === "done") saveFile(result.file, result.fileName);
        settle(result, table.total !== null);
      });
      stopRun = cancel;
      start(table, { format: request.format, ...(limit === undefined ? {} : { limit }) });
    } catch (cause) {
      if (mine === turn) settle({ status: "failed", reason: "read", cause }, true);
    }
  };

  const start = (format: ExportFormat, rows: ExportRequest["rows"], details: ChangeDetails) => {
    if (isRunning) return;
    const { t, request: requestFor, onExport, say } = given();
    const request = requestFor(format, rows);
    onExport?.(request, details);
    halt();
    if (details.canceled) return show(idle);
    last = { format, rows };
    show({ isRunning: true, notice: null });
    say(t("export.running"));
    void run(request);
  };

  return {
    load: () => {
      loadEngine().catch(() => undefined);
    },
    start,
    retry: (details: ChangeDetails) => last && start(last.format, last.rows, details),
    cancel: () => {
      if (isRunning) settle({ status: "canceled" }, true);
    },
    dismiss: () => show(idle),
    stop,
  };
}

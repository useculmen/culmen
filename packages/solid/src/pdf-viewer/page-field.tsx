import { isComposingKey } from "@culmen/core/controls";
import { pdfViewerMessages } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";

export function PageField(props: {
  page: number;
  count: number;
  disabled: boolean;
  onGo: (page: number, event: Event) => void;
}) {
  const { t } = useMessages(pdfViewerMessages);
  const go = (event: Event & { currentTarget: HTMLInputElement }) => {
    const field = event.currentTarget;
    const page = Math.min(Number.parseInt(field.value, 10), props.count);
    if (page >= 1 && page !== props.page) props.onGo(page, event);
    field.value = String(props.page);
  };
  return (
    <div class="culmen-pdf-viewer__place">
      <input
        class="culmen-text-field culmen-pdf-viewer__field"
        data-size="sm"
        inputmode="numeric"
        autocomplete="off"
        aria-label={t("pdfViewer.page")}
        value={String(props.page)}
        disabled={props.disabled}
        onFocus={(event) => event.currentTarget.select()}
        onChange={go}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || isComposingKey(event)) return;
          event.preventDefault();
          go(event);
        }}
      />
      <span class="culmen-pdf-viewer__count">
        {props.count > 0 ? t("pdfViewer.pageCount", { count: props.count }) : ""}
      </span>
    </div>
  );
}

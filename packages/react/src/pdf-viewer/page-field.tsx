"use client";

import { isComposingKey } from "@culmen/core/controls";
import { pdfViewerMessages } from "@culmen/core";
import { useLayoutEffect, useRef } from "react";
import { useMessages } from "../locale/locale.tsx";

interface PageFieldProps {
  page: number;
  count: number;
  disabled: boolean;
  onGo: (page: number, event: Event) => void;
}

export function PageField({ page, count, disabled, onGo }: PageFieldProps) {
  const { t } = useMessages(pdfViewerMessages);
  const field = useRef<HTMLInputElement>(null);
  const go = (event: Event) => {
    const wanted = Math.min(Number.parseInt(field.current!.value, 10), count);
    field.current!.value = String(page);
    if (wanted >= 1 && wanted !== page) onGo(wanted, event);
  };
  useLayoutEffect(() => {
    field.current!.value = String(page);
  }, [page]);
  return (
    <div className="culmen-pdf-viewer__place">
      <input
        ref={field}
        className="culmen-text-field culmen-pdf-viewer__field"
        data-size="sm"
        inputMode="numeric"
        autoComplete="off"
        aria-label={t("pdfViewer.page")}
        disabled={disabled}
        onFocus={(event) => event.currentTarget.select()}
        onBlur={(event) => go(event.nativeEvent)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || isComposingKey(event.nativeEvent)) return;
          event.preventDefault();
          go(event.nativeEvent);
        }}
      />
      <span className="culmen-pdf-viewer__count">
        {count > 0 ? t("pdfViewer.pageCount", { count }) : ""}
      </span>
    </div>
  );
}

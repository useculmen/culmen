"use client";

import { isComposingKey } from "@culmen/core/controls";
import { pdfViewerMessages } from "@culmen/core";
import { pdfSearchResult, type PdfViewState } from "@culmen/core/engines/pdf";
import { chevronDownIcon, chevronUpIcon, closeIcon } from "@culmen/icons";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useSpeaker } from "../speak.ts";

interface PdfSearchProps {
  id: string;
  query: string;
  search: PdfViewState["search"];
  onQuery: (query: string) => void;
  onStep: (direction: 1 | -1) => void;
  onClose: () => void;
}

export function PdfSearch({ id, query, search, onQuery, onStep, onClose }: PdfSearchProps) {
  const { t } = useMessages(pdfViewerMessages);
  const result = pdfSearchResult(search, t);
  const status = useSpeaker<HTMLSpanElement>(
    () => ({ level: "quiet" }),
    () => (search.isDone ? result : ""),
  );
  return (
    <div
      id={id}
      className="culmen-pdf-viewer__search"
      role="search"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || isComposingKey(event.nativeEvent)) return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <input
        className="culmen-text-field culmen-pdf-viewer__query"
        data-size="sm"
        type="text"
        enterKeyHint="search"
        autoComplete="off"
        aria-label={t("pdfViewer.find")}
        value={query}
        onChange={(event) => onQuery(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || isComposingKey(event.nativeEvent)) return;
          event.preventDefault();
          onStep(event.shiftKey ? -1 : 1);
        }}
      />
      <span className="culmen-pdf-viewer__result" role="status" ref={status}>
        {result}
      </span>
      <IconButton
        icon={chevronUpIcon}
        aria-label={t("pdfViewer.previous")}
        size="sm"
        disabled={search.count === 0}
        onClick={() => onStep(-1)}
      />
      <IconButton
        icon={chevronDownIcon}
        aria-label={t("pdfViewer.next")}
        size="sm"
        disabled={search.count === 0}
        onClick={() => onStep(1)}
      />
      <IconButton
        icon={closeIcon}
        aria-label={t("pdfViewer.closeFind")}
        size="sm"
        onClick={onClose}
      />
    </div>
  );
}

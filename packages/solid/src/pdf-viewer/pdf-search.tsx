import { isComposingKey } from "@culmen/core/controls";
import { pdfViewerMessages } from "@culmen/core";
import { pdfSearchResult, type PdfViewState } from "@culmen/core/engines/pdf";
import { chevronDownIcon, chevronUpIcon, closeIcon } from "@culmen/icons";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

export function PdfSearch(props: {
  id: string;
  query: string;
  search: PdfViewState["search"];
  onQuery: (query: string) => void;
  onStep: (direction: 1 | -1) => void;
  onClose: () => void;
}) {
  const { t } = useMessages(pdfViewerMessages);
  const result = () => pdfSearchResult(props.search, t);
  return (
    <div
      id={props.id}
      class="culmen-pdf-viewer__search"
      role="search"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || isComposingKey(event)) return;
        event.preventDefault();
        event.stopPropagation();
        props.onClose();
      }}
    >
      <input
        class="culmen-text-field culmen-pdf-viewer__query"
        data-size="sm"
        type="text"
        enterkeyhint="search"
        autocomplete="off"
        aria-label={t("pdfViewer.find")}
        value={props.query}
        onInput={(event) => props.onQuery(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || isComposingKey(event)) return;
          event.preventDefault();
          props.onStep(event.shiftKey ? -1 : 1);
        }}
      />
      <span
        class="culmen-pdf-viewer__result"
        role="status"
        ref={createSpeaker(
          () => ({ level: "quiet" }),
          () => (props.search.isDone ? result() : ""),
        )}
      >
        {result()}
      </span>
      <IconButton
        icon={chevronUpIcon}
        aria-label={t("pdfViewer.previous")}
        size="sm"
        disabled={props.search.count === 0}
        onClick={() => props.onStep(-1)}
      />
      <IconButton
        icon={chevronDownIcon}
        aria-label={t("pdfViewer.next")}
        size="sm"
        disabled={props.search.count === 0}
        onClick={() => props.onStep(1)}
      />
      <IconButton
        icon={closeIcon}
        aria-label={t("pdfViewer.closeFind")}
        size="sm"
        onClick={() => props.onClose()}
      />
    </div>
  );
}

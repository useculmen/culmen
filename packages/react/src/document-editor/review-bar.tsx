"use client";

import { documentEditorMessages } from "@culmen/core";
import type { DocumentReview } from "@culmen/core/engines/document-session";
import { chevronDownIcon, chevronUpIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useSpeaker } from "../speak.ts";

export interface ReviewBarProps extends DocumentReview {
  isReady: boolean;
  onStep: (by: -1 | 1) => void;
  onKeep: ((all: boolean, event: Event) => void) | undefined;
  onUndo: ((all: boolean, event: Event) => void) | undefined;
}

export function ReviewBar({
  change,
  index,
  total,
  isReady,
  isPlaced,
  hasPlaced,
  onStep,
  onKeep,
  onUndo,
}: ReviewBarProps) {
  const { t } = useMessages(documentEditorMessages);
  const speaker = useSpeaker<HTMLDivElement>(() => ({ level: "quiet" }));
  const isMany = total > 1;
  const position = t("documentEditor.position", { index: index + 1, total });
  const label = change.label ?? position;
  const undoText = t("documentEditor.undoChange");
  const keepText = t("documentEditor.keep");
  return (
    <div
      className="culmen-document-editor__review"
      role="group"
      aria-label={t("documentEditor.review")}
    >
      <div className="culmen-document-editor__change" role="status" ref={speaker}>
        <span className="culmen-document-editor__position">{position}</span>
        {change.label && <span className="culmen-document-editor__label">{change.label}</span>}
        {change.by.name && <span className="culmen-document-editor__by">{change.by.name}</span>}
        {isReady && !isPlaced && (
          <span className="culmen-document-editor__problem">{t("documentEditor.moved")}</span>
        )}
      </div>
      {isMany && (
        <div className="culmen-document-editor__steps">
          <IconButton
            size="sm"
            icon={chevronUpIcon}
            aria-label={t("documentEditor.previous")}
            onClick={() => onStep(-1)}
          />
          <IconButton
            size="sm"
            icon={chevronDownIcon}
            aria-label={t("documentEditor.next")}
            onClick={() => onStep(1)}
          />
        </div>
      )}
      <div className="culmen-document-editor__decisions">
        {onUndo && (
          <Button
            size="sm"
            variant="ghost"
            aria-label={t("documentEditor.action", { action: undoText, label })}
            onClick={(event) => onUndo(false, event.nativeEvent)}
          >
            {undoText}
          </Button>
        )}
        {onKeep && (
          <Button
            size="sm"
            variant="outline"
            aria-label={t("documentEditor.action", { action: keepText, label })}
            disabled={!isPlaced}
            onClick={(event) => onKeep(false, event.nativeEvent)}
          >
            {keepText}
          </Button>
        )}
        {isMany && onUndo && (
          <Button size="sm" variant="ghost" onClick={(event) => onUndo(true, event.nativeEvent)}>
            {t("documentEditor.undoAll")}
          </Button>
        )}
        {isMany && onKeep && (
          <Button
            size="sm"
            variant="ghost"
            disabled={!hasPlaced}
            onClick={(event) => onKeep(true, event.nativeEvent)}
          >
            {t("documentEditor.keepAll")}
          </Button>
        )}
      </div>
    </div>
  );
}

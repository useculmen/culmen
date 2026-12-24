import { Show } from "solid-js";
import { documentEditorMessages } from "@culmen/core";
import type { DocumentChange } from "@culmen/core/engines/document";
import { chevronDownIcon, chevronUpIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

export interface ReviewBarProps {
  change: DocumentChange;
  index: number;
  total: number;
  isReady: boolean;
  isPlaced: boolean;
  hasPlaced: boolean;
  onStep: (by: -1 | 1) => void;
  onKeep: ((all: boolean, event: Event) => void) | undefined;
  onUndo: ((all: boolean, event: Event) => void) | undefined;
}

export function ReviewBar(props: ReviewBarProps) {
  const { t } = useMessages(documentEditorMessages);
  const isMany = () => props.total > 1;
  const label = () => props.change.label ?? position();
  const position = () =>
    t("documentEditor.position", { index: props.index + 1, total: props.total });
  const named = (action: string) => t("documentEditor.action", { action, label: label() });
  return (
    <div
      class="culmen-document-editor__review"
      role="group"
      aria-label={t("documentEditor.review")}
    >
      <div
        class="culmen-document-editor__change"
        role="status"
        ref={createSpeaker(() => ({ level: "quiet" }))}
      >
        <span class="culmen-document-editor__position">{position()}</span>
        <Show when={props.change.label}>
          {(text) => <span class="culmen-document-editor__label">{text()}</span>}
        </Show>
        <Show when={props.change.by.name}>
          {(name) => <span class="culmen-document-editor__by">{name()}</span>}
        </Show>
        <Show when={props.isReady && !props.isPlaced}>
          <span class="culmen-document-editor__problem">{t("documentEditor.moved")}</span>
        </Show>
      </div>
      <Show when={isMany()}>
        <div class="culmen-document-editor__steps">
          <IconButton
            size="sm"
            icon={chevronUpIcon}
            aria-label={t("documentEditor.previous")}
            onClick={() => props.onStep(-1)}
          />
          <IconButton
            size="sm"
            icon={chevronDownIcon}
            aria-label={t("documentEditor.next")}
            onClick={() => props.onStep(1)}
          />
        </div>
      </Show>
      <div class="culmen-document-editor__decisions">
        <Show when={props.onUndo}>
          <Button
            size="sm"
            variant="ghost"
            aria-label={named(t("documentEditor.undoChange"))}
            onClick={(event) => props.onUndo?.(false, event)}
          >
            {t("documentEditor.undoChange")}
          </Button>
        </Show>
        <Show when={props.onKeep}>
          <Button
            size="sm"
            variant="outline"
            aria-label={named(t("documentEditor.keep"))}
            disabled={!props.isPlaced}
            onClick={(event) => props.onKeep?.(false, event)}
          >
            {t("documentEditor.keep")}
          </Button>
        </Show>
        <Show when={isMany() && props.onUndo}>
          <Button size="sm" variant="ghost" onClick={(event) => props.onUndo?.(true, event)}>
            {t("documentEditor.undoAll")}
          </Button>
        </Show>
        <Show when={isMany() && props.onKeep}>
          <Button
            size="sm"
            variant="ghost"
            disabled={!props.hasPlaced}
            onClick={(event) => props.onKeep?.(true, event)}
          >
            {t("documentEditor.keepAll")}
          </Button>
        </Show>
      </div>
    </div>
  );
}

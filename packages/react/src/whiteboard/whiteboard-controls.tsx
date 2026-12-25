"use client";

import { whiteboardMessages } from "@culmen/core";
import {
  whiteboardToolNames,
  whiteboardTools,
  type WhiteboardContent,
  type WhiteboardItem,
} from "@culmen/core/engines/whiteboard";
import { whiteboardHandles } from "@culmen/core/engines/whiteboard-primitive";
import {
  circleIcon,
  cropIcon,
  maximizeIcon,
  moreHorizontalIcon,
  navigationIcon,
  notesIcon,
  redoIcon,
  arrowUpRightIcon,
  squareIcon,
  typographyIcon,
  undoIcon,
  zoomInIcon,
  zoomOutIcon,
} from "@culmen/icons";
import { memo, type MouseEvent } from "react";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Part } from "../part.tsx";
import { useBoardState, type WhiteboardHandle } from "./whiteboard-object.tsx";

const toolIcons = {
  select: navigationIcon,
  note: notesIcon,
  text: typographyIcon,
  rectangle: squareIcon,
  ellipse: circleIcon,
  diamond: squareIcon,
  connector: arrowUpRightIcon,
  frame: cropIcon,
};

const Tools = memo(function ToolParts({ canvas }: { canvas: WhiteboardHandle }) {
  const { t } = useMessages(whiteboardMessages);
  return (
    <div className="culmen-whiteboard__tools" role="group" aria-label={t("whiteboard.tools")}>
      {whiteboardTools.map((tool) => (
        <Part
          key={tool}
          of={canvas}
          slot="tool"
          keyed={{ value: tool }}
          as="button"
          render={
            <IconButton
              className="culmen-whiteboard__tool"
              data-tool={tool}
              size="sm"
              icon={toolIcons[tool]}
              aria-label={t(whiteboardToolNames[tool])}
            />
          }
        />
      ))}
    </div>
  );
});

const Controls = memo(function ControlParts({
  canvas,
  readOnly,
}: {
  canvas: WhiteboardHandle;
  readOnly: boolean;
}) {
  const { t } = useMessages(whiteboardMessages);
  return (
    <div className="culmen-whiteboard__controls" role="group" aria-label={t("whiteboard.controls")}>
      {!readOnly && (
        <>
          <Part
            of={canvas}
            slot="undo"
            keyed={{}}
            as="button"
            render={<IconButton size="sm" icon={undoIcon} aria-label={t("whiteboard.undo")} />}
          />
          <Part
            of={canvas}
            slot="redo"
            keyed={{}}
            as="button"
            render={<IconButton size="sm" icon={redoIcon} aria-label={t("whiteboard.redo")} />}
          />
        </>
      )}
      <IconButton
        size="sm"
        icon={zoomOutIcon}
        aria-label={t("whiteboard.zoomOut")}
        onClick={() => canvas.api.viewport.zoomBy(0.8)}
      />
      <IconButton
        size="sm"
        icon={zoomInIcon}
        aria-label={t("whiteboard.zoomIn")}
        onClick={() => canvas.api.viewport.zoomBy(1.25)}
      />
      <IconButton
        size="sm"
        icon={maximizeIcon}
        aria-label={t("whiteboard.fit")}
        onClick={(event) => canvas.api.fit(event.nativeEvent)}
      />
    </div>
  );
});

interface SelectionProps {
  canvas: WhiteboardHandle;
  board: WhiteboardContent<WhiteboardItem>;
  readOnly: boolean;
  isMenuOpen: boolean;
  onPreload: () => void;
  onMenu: (event: MouseEvent<HTMLElement>) => void;
}

const Selection = memo(function SelectionParts({
  canvas,
  board,
  readOnly,
  isMenuOpen,
  onPreload,
  onMenu,
}: SelectionProps) {
  const { t } = useMessages(whiteboardMessages);
  const selection = useBoardState(canvas, "selection");
  const selected = new Set(selection);
  const items = board.objects.filter(({ id }) => selected.has(id));
  if (items.length === 0) return null;
  const isLines = items.every(({ kind }) => kind === "connector");
  return (
    <Part
      of={canvas}
      slot="selection"
      keyed={{}}
      as="div"
      className="culmen-whiteboard__selection"
      data-connectors={isLines ? "" : undefined}
    >
      {!readOnly && (
        <>
          {isLines &&
            items.length === 1 &&
            (["from", "to"] as const).map((side) => (
              <Part
                key={side}
                of={canvas}
                slot="end"
                keyed={{ value: side }}
                as="button"
                type="button"
                className="culmen-whiteboard__end"
                data-end={side}
                aria-label={t(`whiteboard.${side}`)}
              />
            ))}
          {!isLines &&
            whiteboardHandles.map((side) =>
              side === "se" ? (
                <Part
                  key={side}
                  of={canvas}
                  slot="handle"
                  keyed={{ value: side }}
                  as="button"
                  type="button"
                  className="culmen-whiteboard__handle"
                  data-side={side}
                  aria-label={t("whiteboard.resize")}
                />
              ) : (
                <Part
                  key={side}
                  of={canvas}
                  slot="handle"
                  keyed={{ value: side }}
                  as="span"
                  className="culmen-whiteboard__handle"
                  data-side={side}
                  aria-hidden="true"
                />
              ),
            )}
          <IconButton
            className="culmen-whiteboard__menu"
            icon={moreHorizontalIcon}
            size="sm"
            variant="outline"
            tooltip={false}
            aria-label={t("whiteboard.actions")}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            onPointerEnter={onPreload}
            onClick={onMenu}
          />
        </>
      )}
    </Part>
  );
});

export function WhiteboardTools({ canvas }: { canvas: WhiteboardHandle }) {
  return <Tools canvas={canvas} />;
}

export function WhiteboardControls(props: { canvas: WhiteboardHandle; readOnly: boolean }) {
  return <Controls {...props} />;
}

export function WhiteboardSelection(props: SelectionProps) {
  return <Selection {...props} />;
}

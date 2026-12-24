"use client";

import { flowCanvasMessages } from "@culmen/core";
import { addIcon, maximizeIcon, redoIcon, undoIcon, zoomInIcon, zoomOutIcon } from "@culmen/icons";
import { memo, useSyncExternalStore, type MouseEvent } from "react";
import { Button } from "../button/button.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Part } from "../part.tsx";
import type { CanvasHandle } from "./flow-node.tsx";

interface ControlsProps {
  canvas: CanvasHandle;
  readOnly: boolean;
  isEmpty: boolean;
  onAdd: (event: MouseEvent<HTMLElement>) => void;
}

export function FirstNode({ canvas, readOnly, onAdd }: Omit<ControlsProps, "isEmpty">) {
  const { t } = useMessages(flowCanvasMessages);
  return (
    <div className="culmen-flow-canvas__empty">
      <p className="culmen-flow-canvas__empty-text">{t("flowCanvas.empty")}</p>
      {!readOnly && (
        <Part
          of={canvas}
          slot="first"
          keyed={{}}
          as="button"
          render={
            <Button startIcon={addIcon} aria-haspopup="menu" onClick={onAdd}>
              {t("flowCanvas.addFirst")}
            </Button>
          }
        />
      )}
    </div>
  );
}

export function Choosing({ canvas }: { canvas: CanvasHandle }) {
  const { t } = useMessages(flowCanvasMessages);
  const isChoosing = useSyncExternalStore(
    canvas.instance.subscribe,
    () => canvas.instance.get().connecting?.keyboard === true,
    () => false,
  );
  if (!isChoosing) return null;
  return (
    <div className="culmen-flow-canvas__choosing">
      {t("flowCanvas.choose")}
      <Button size="sm" variant="ghost" onClick={() => canvas.api.stopConnecting()}>
        {t("flowCanvas.stop")}
      </Button>
    </div>
  );
}

function ControlParts({ canvas, readOnly, isEmpty, onAdd }: ControlsProps) {
  const { t } = useMessages(flowCanvasMessages);
  return (
    <div
      className="culmen-flow-canvas__controls"
      role="group"
      aria-label={t("flowCanvas.controls")}
    >
      {!readOnly && !isEmpty && (
        <Button
          size="sm"
          variant="outline"
          startIcon={addIcon}
          className="culmen-flow-canvas__add"
          aria-haspopup="menu"
          onClick={onAdd}
        >
          {t("flowCanvas.add")}
        </Button>
      )}
      <div className="culmen-flow-canvas__quiet">
        {!readOnly && (
          <>
            <Part
              of={canvas}
              slot="undo"
              keyed={{}}
              as="button"
              render={<IconButton size="sm" icon={undoIcon} aria-label={t("flowCanvas.undo")} />}
            />
            <Part
              of={canvas}
              slot="redo"
              keyed={{}}
              as="button"
              render={<IconButton size="sm" icon={redoIcon} aria-label={t("flowCanvas.redo")} />}
            />
          </>
        )}
        <IconButton
          size="sm"
          icon={zoomOutIcon}
          aria-label={t("flowCanvas.zoomOut")}
          onClick={() => canvas.api.viewport.zoomBy(0.8)}
        />
        <IconButton
          size="sm"
          icon={zoomInIcon}
          aria-label={t("flowCanvas.zoomIn")}
          onClick={() => canvas.api.viewport.zoomBy(1.25)}
        />
        <IconButton
          size="sm"
          icon={maximizeIcon}
          aria-label={t("flowCanvas.fit")}
          onClick={(event) => canvas.api.fit(event.nativeEvent)}
        />
      </div>
    </div>
  );
}

const Kept = memo(ControlParts);

export function FlowControls(props: ControlsProps) {
  return <Kept {...props} />;
}

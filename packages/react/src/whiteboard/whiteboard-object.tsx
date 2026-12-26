"use client";

import { whiteboardMessages } from "@culmen/core";
import {
  customKindOf,
  itemLabel,
  kindNameOf,
  sameValue,
  type WhiteboardContent,
  type WhiteboardItem,
} from "@culmen/core/engines/whiteboard";
import {
  readWhiteboard,
  type whiteboardPrimitive,
  type WhiteboardPrimitiveState,
} from "@culmen/core/engines/whiteboard-primitive";
import type { PrimitiveHandle } from "@ui-sdk/react/primitive";
import { memo, useSyncExternalStore } from "react";
import { useMessages } from "../locale/locale.tsx";
import { Part } from "../part.tsx";
import type { WhiteboardKind } from "./types.ts";

export type WhiteboardHandle = PrimitiveHandle<typeof whiteboardPrimitive>;

export function useBoardState<Name extends keyof WhiteboardPrimitiveState>(
  { instance }: WhiteboardHandle,
  name: Name,
): WhiteboardPrimitiveState[Name] {
  const read = () => instance.get()[name];
  return useSyncExternalStore(instance.subscribe, read, read);
}

interface ItemProps {
  canvas: WhiteboardHandle;
  item: WhiteboardItem;
  component: WhiteboardKind["component"] | undefined;
  label: string;
  position: number;
  count: number;
}

const Item = memo(function ObjectPart({
  canvas,
  item,
  component: Drawing,
  label,
  position,
  count,
}: ItemProps) {
  const { t } = useMessages(whiteboardMessages);
  const { id, kind, text } = item;
  const keyed =
    kind === "connector"
      ? { value: id, from: item.from.object, to: item.to.object }
      : { value: id };
  return (
    <Part
      of={canvas}
      slot="object"
      keyed={keyed}
      as="div"
      role="option"
      className="culmen-whiteboard__object"
      aria-label={Drawing ? undefined : label}
      aria-posinset={position}
      aria-setsize={count}
      data-object={id}
      data-kind={kind}
      data-form={"form" in item ? item.form : undefined}
      data-color={"color" in item ? item.color : undefined}
    >
      {(kind === "connector" || kind === "stroke") && (
        <svg className="culmen-whiteboard__drawing" aria-hidden="true">
          <Part
            of={canvas}
            slot="reach"
            keyed={keyed}
            as="path"
            className="culmen-whiteboard__reach"
          />
          <Part
            of={canvas}
            slot="line"
            keyed={keyed}
            as="path"
            className="culmen-whiteboard__line"
          />
        </svg>
      )}
      {kind === "frame" ? (
        <span className="culmen-whiteboard__title" data-title="">
          {text || kindNameOf(item, t)}
        </span>
      ) : kind === "custom" && Drawing ? (
        <>
          <span className="culmen-whiteboard__name">{label}</span>
          <div className="culmen-whiteboard__custom" inert>
            <Drawing item={item} />
          </div>
        </>
      ) : (
        kind !== "stroke" && <span className="culmen-whiteboard__text">{text}</span>
      )}
    </Part>
  );
}, sameValue);

interface BoardProps {
  canvas: WhiteboardHandle;
  board: WhiteboardContent<WhiteboardItem>;
  kinds: readonly WhiteboardKind[];
}

const ObjectList = memo(function ObjectParts({
  canvas,
  board,
  kinds,
  hintId,
}: BoardProps & { hintId: string }) {
  const { t } = useMessages(whiteboardMessages);
  const drawn = useBoardState(canvas, "drawn");
  const { places, reading, groups } = readWhiteboard(board);
  const positions = new Map(reading.map(({ id }, index) => [id, index + 1]));
  return (
    <Part
      of={canvas}
      slot="objects"
      keyed={{}}
      as="div"
      role="listbox"
      className="culmen-whiteboard__objects"
      aria-multiselectable="true"
      aria-label={t("whiteboard.objects")}
      aria-describedby={hintId}
    >
      {drawn.map((id) => {
        const item = places[id];
        return (
          item && (
            <Item
              key={id}
              canvas={canvas}
              item={item}
              component={item.kind === "custom" ? customKindOf(kinds, item)?.component : undefined}
              label={itemLabel(
                item,
                t,
                kinds,
                (other) => places[other],
                groups.get(item.group ?? ""),
              )}
              position={positions.get(id)!}
              count={reading.length}
            />
          )
        );
      })}
    </Part>
  );
});

function Editor({ canvas, item }: { canvas: WhiteboardHandle; item: WhiteboardItem }) {
  const { t } = useMessages(whiteboardMessages);
  const draft = useBoardState(canvas, "draft");
  return (
    <Part
      of={canvas}
      slot="editor"
      keyed={{}}
      as="div"
      className="culmen-whiteboard__editor"
      data-kind={item.kind}
      data-form={"form" in item ? item.form : undefined}
      data-color={"color" in item ? item.color : undefined}
    >
      <div className="culmen-whiteboard__writing">
        <span className="culmen-whiteboard__measure" aria-hidden="true">
          {`${draft}\u200b`}
        </span>
        <Part
          of={canvas}
          slot="field"
          keyed={{}}
          as="textarea"
          className="culmen-whiteboard__field"
          rows={1}
          aria-label={t("whiteboard.edit", { kind: kindNameOf(item, t) })}
          defaultValue={item.text ?? ""}
        />
      </div>
    </Part>
  );
}

const OpenEditor = memo(function EditorPart({ canvas, board }: Omit<BoardProps, "kinds">) {
  const editing = useBoardState(canvas, "editing");
  const item = editing === null ? undefined : readWhiteboard(board).places[editing];
  return item ? <Editor key={item.id} canvas={canvas} item={item} /> : null;
});

const Picture = memo(function PictureParts({ canvas }: { canvas: WhiteboardHandle }) {
  const isPicture = useBoardState(canvas, "isPicture");
  return (
    <>
      {isPicture &&
        (["picture", "lifted", "inks"] as const).map((slot) => (
          <Part
            key={slot}
            of={canvas}
            slot={slot}
            keyed={{}}
            as={slot === "inks" ? "span" : "canvas"}
            className={slot === "inks" ? "culmen-whiteboard__inks" : "culmen-whiteboard__picture"}
            aria-hidden="true"
          />
        ))}
    </>
  );
});

export function WhiteboardObjects(props: BoardProps & { hintId: string }) {
  return (
    <>
      <Picture canvas={props.canvas} />
      <ObjectList {...props} />
      <OpenEditor canvas={props.canvas} board={props.board} />
    </>
  );
}

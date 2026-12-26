"use client";

import { whiteboardMessages } from "@culmen/core";
import {
  colorOfPerson,
  customKindOf,
  itemLabel,
  kindNameOf,
  labelWithNames,
  personArrow,
  pointerOf,
  sameValue,
  type WhiteboardContent,
  type WhiteboardItem,
  type WhiteboardPerson,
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
  address: string | null | undefined;
  label: string;
  position: number;
  count: number;
}

const Item = memo(function ObjectPart({
  canvas,
  item,
  component: Drawing,
  address,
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
        kind !== "stroke" && (
          <>
            {address && (
              <Part
                of={canvas}
                slot="image"
                keyed={{ value: id }}
                as="img"
                className="culmen-whiteboard__image"
                src={address}
                alt=""
                draggable={false}
              />
            )}
            <span className="culmen-whiteboard__text">
              {text || (kind === "image" ? kindNameOf(item, t) : undefined)}
            </span>
          </>
        )
      )}
    </Part>
  );
}, sameValue);

interface BoardProps {
  canvas: WhiteboardHandle;
  board: WhiteboardContent<WhiteboardItem>;
  kinds: readonly WhiteboardKind[];
}

interface ObjectsProps extends BoardProps {
  resolveImage: ((src: string) => string | null) | undefined;
  names: Record<string, string[]>;
  hintId: string;
}

const ObjectList = memo(function ObjectParts({
  canvas,
  board,
  kinds,
  resolveImage,
  names,
  hintId,
}: ObjectsProps) {
  const { t, locale } = useMessages(whiteboardMessages);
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
              address={item.kind === "image" ? resolveImage?.(item.src) : undefined}
              label={labelWithNames(
                itemLabel(item, t, kinds, (other) => places[other], groups.get(item.group ?? "")),
                id,
                names,
                t,
                locale,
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
          aria-label={
            item.kind === "image"
              ? t("whiteboard.description")
              : t("whiteboard.edit", { kind: kindNameOf(item, t) })
          }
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

const Coming = memo(function ComingParts({ canvas }: { canvas: WhiteboardHandle }) {
  const coming = useBoardState(canvas, "coming");
  return (
    <>
      {coming
        .filter(({ status }) => status !== "failed")
        .map(({ id, preview, x, y, width, height }) => (
          <img
            key={id}
            className="culmen-whiteboard__coming"
            src={preview}
            alt=""
            draggable={false}
            style={{ transform: `translate(${x}px,${y}px)`, width, height }}
          />
        ))}
    </>
  );
});

interface PersonProps {
  canvas: WhiteboardHandle;
  person: WhiteboardPerson;
}

const Outline = memo(function OutlinePart({ canvas, person }: PersonProps) {
  return (
    <Part
      of={canvas}
      slot="outline"
      keyed={{ value: person.id }}
      as="path"
      className="culmen-whiteboard__outline"
      data-color={colorOfPerson(person)}
    />
  );
});

const Person = memo(function PersonPart({ canvas, person }: PersonProps) {
  return (
    <Part
      of={canvas}
      slot="person"
      keyed={{ value: person.id }}
      as="div"
      className="culmen-whiteboard__person"
      data-color={colorOfPerson(person)}
      data-pointing={pointerOf(person) ? "" : undefined}
    >
      <svg className="culmen-whiteboard__arrow" viewBox="0 0 16 16">
        <path d={personArrow} />
      </svg>
      <span className="culmen-whiteboard__person-name">{person.name}</span>
    </Part>
  );
});

const People = memo(function PeopleParts({
  canvas,
  people,
}: {
  canvas: WhiteboardHandle;
  people: readonly WhiteboardPerson[];
}) {
  return (
    <>
      {people.length > 0 && (
        <div className="culmen-whiteboard__people" aria-hidden="true">
          <svg className="culmen-whiteboard__outlines">
            {people.map((person) => (
              <Outline key={person.id} canvas={canvas} person={person} />
            ))}
          </svg>
          {people.map((person) => (
            <Person key={person.id} canvas={canvas} person={person} />
          ))}
        </div>
      )}
    </>
  );
});

export function WhiteboardObjects({
  people,
  ...props
}: ObjectsProps & { people: readonly WhiteboardPerson[] }) {
  return (
    <>
      <Picture canvas={props.canvas} />
      <ObjectList {...props} />
      <Coming canvas={props.canvas} />
      <People canvas={props.canvas} people={people} />
      <OpenEditor canvas={props.canvas} board={props.board} />
    </>
  );
}

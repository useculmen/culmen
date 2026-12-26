"use client";

import { attributeChange, whiteboardMessages } from "@culmen/core";
import {
  itemLabel,
  kindNameOf,
  namesBySelected,
  toolNameOf,
  type WhiteboardContent,
  type WhiteboardItem,
  type WhiteboardPerson,
  type WhiteboardPoint,
} from "@culmen/core/engines/whiteboard";
import { readWhiteboard, whiteboardPrimitive } from "@culmen/core/engines/whiteboard-primitive";
import { usePrimitive } from "@ui-sdk/react/primitive";
import { useId, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { classes } from "../classes.ts";
import type { MenuFocus } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { Part } from "../part.tsx";
import { useStableActions } from "../stable-actions.ts";
import { useStableHandle } from "../stable-handle.ts";
import { useKept } from "../use-kept.ts";
import type { WhiteboardKind, WhiteboardProps } from "./types.ts";
import {
  WhiteboardControls,
  WhiteboardSelection,
  WhiteboardTools,
} from "./whiteboard-controls.tsx";
import { WhiteboardObjects } from "./whiteboard-object.tsx";

const loadMenu = () => import("./whiteboard-menu.tsx");

type LoadedMenu = Awaited<ReturnType<typeof loadMenu>>;

const emptyBoard: WhiteboardContent<WhiteboardItem> = { version: 1, objects: [] };

const noKinds: readonly WhiteboardKind[] = [];

const noPeople: readonly WhiteboardPerson[] = [];

export function Whiteboard({
  readOnly = false,
  kinds = noKinds,
  board: given,
  defaultBoard = emptyBoard,
  onBoardChange,
  selection,
  defaultSelection,
  onSelectionChange,
  view,
  defaultView,
  onViewChange,
  tool,
  defaultTool,
  onToolChange,
  resolveImage,
  uploadImage,
  people: givenPeople = noPeople,
  onPointerChange,
  className,
  ref,
  ...rest
}: WhiteboardProps) {
  const { t } = useMessages(whiteboardMessages);
  const hintId = useId();
  const [own, setOwn] = useState(defaultBoard);
  const board = given ?? own;
  const people = useKept(givenPeople);
  const names = useKept(namesBySelected(people));

  const [Menu, setMenu] = useState<LoadedMenu>();
  const [anchor, setAnchor] = useState<HTMLElement | WhiteboardPoint | null>(null);
  const [menuFocus, setMenuFocus] = useState<MenuFocus | null>(null);

  const load = () =>
    void loadMenu().then(setMenu, () => {
      setMenuFocus(null);
    });
  const openMenu = (at: HTMLElement | WhiteboardPoint, focus: MenuFocus) => {
    setAnchor(at);
    setMenuFocus(focus);
    load();
  };

  const handle = usePrimitive(whiteboardPrimitive, {
    board,
    kinds,
    readOnly,
    onBoardChange: (next, details) => {
      onBoardChange?.(next, attributeChange(details));
      if (!details.canceled) setOwn(next);
    },
    selection,
    defaultSelection,
    onSelectionChange: (next, details) => onSelectionChange?.(next, attributeChange(details)),
    view,
    defaultView,
    onViewChange: (next, details) => onViewChange?.(next, attributeChange(details)),
    tool,
    defaultTool,
    onToolChange: (next, details) => onToolChange?.(next, attributeChange(details)),
    resolveImage,
    uploadImage,
    people,
    onPointerChange,
    onMenu: ({ clientX: x, clientY: y }) => openMenu({ x, y }, "popup"),
    label: (item, itemOf) => itemLabel(item, t, kinds, itemOf),
    name: (item) => kindNameOf(item, t),
    message: (said) => {
      if (said.type === "placing")
        return t("whiteboard.placing", { tool: toolNameOf(said.tool, t, kinds) });
      const { type, ...values } = said;
      return t(
        `whiteboard.${type}`,
        ("zoom" in values ? { zoom: Math.round(values.zoom * 100) } : values) as never,
      );
    },
  });
  const canvas = useStableHandle(handle);
  const actions = useStableActions({
    preload: load,
    openMenu: (event: MouseEvent<HTMLElement>) =>
      openMenu(event.currentTarget, event.detail === 0 ? "first" : "popup"),
  });
  const { places, groups } = readWhiteboard(board);
  const selected = () => canvas.instance.get().selection.flatMap((id) => places[id] ?? []);

  return (
    <Part
      role="group"
      {...rest}
      of={handle}
      slot="root"
      keyed={{}}
      as="div"
      {...(ref && { ref })}
      className={classes("culmen-whiteboard", className)}
      data-read-only={readOnly ? "" : undefined}
    >
      <span className="culmen-whiteboard__hint" id={hintId}>
        {t(readOnly ? "whiteboard.readOnlyHint" : "whiteboard.hint")}
      </span>
      {!readOnly && (
        <WhiteboardTools canvas={canvas} kinds={kinds} takesImages={uploadImage !== undefined} />
      )}
      <Part of={handle} slot="surface" keyed={{}} as="div" className="culmen-whiteboard__surface">
        <Part of={handle} slot="pane" keyed={{}} as="div" className="culmen-whiteboard__pane">
          <Part of={handle} slot="world" keyed={{}} as="div" className="culmen-whiteboard__world">
            <WhiteboardObjects
              canvas={canvas}
              board={board}
              kinds={kinds}
              resolveImage={resolveImage}
              people={people}
              names={names}
              hintId={hintId}
            />
          </Part>
        </Part>
        <svg className="culmen-whiteboard__guides" aria-hidden="true">
          <Part
            of={handle}
            slot="guides"
            keyed={{}}
            as="path"
            className="culmen-whiteboard__guide"
          />
          <Part
            of={handle}
            slot="newLine"
            keyed={{}}
            as="path"
            className="culmen-whiteboard__new-line"
          />
          <Part
            of={handle}
            slot="newStroke"
            keyed={{}}
            as="path"
            className="culmen-whiteboard__new-stroke"
          />
        </svg>
        <Part of={handle} slot="new" keyed={{}} as="div" className="culmen-whiteboard__new" />
        <Part of={handle} slot="lasso" keyed={{}} as="div" className="culmen-whiteboard__lasso" />
        <WhiteboardSelection
          canvas={canvas}
          board={board}
          readOnly={readOnly}
          isMenuOpen={menuFocus !== null}
          onPreload={actions.preload}
          onMenu={actions.openMenu}
        />
      </Part>
      {board.objects.length === 0 && (
        <div className="culmen-whiteboard__empty">
          <p className="culmen-whiteboard__empty-text">{t("whiteboard.empty")}</p>
          {!readOnly && (
            <p className="culmen-whiteboard__empty-text">{t("whiteboard.emptyHint")}</p>
          )}
        </div>
      )}
      <WhiteboardControls canvas={canvas} readOnly={readOnly} />
      {Menu && anchor && (
        <Menu.WhiteboardMenu
          anchor={anchor}
          focus={menuFocus}
          items={selected()}
          kinds={kinds}
          groups={groups}
          itemOf={(id) => places[id]}
          onAct={(action, event) => canvas.api.act(action, event)}
          onEdit={() => {
            const [first] = selected();
            if (first) flushSync(() => void canvas.api.startEditing(first.id));
          }}
          onRemove={(event) =>
            flushSync(() => void canvas.api.remove(canvas.instance.get().selection, event))
          }
          onClose={() => setMenuFocus(null)}
          finalFocus={canvas.api.focusAfterMenu}
        />
      )}
    </Part>
  );
}

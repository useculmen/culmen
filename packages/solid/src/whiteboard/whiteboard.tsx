import { attributeChange, keepEqual, whiteboardMessages, type ChangeDetails } from "@culmen/core";
import {
  colorIn,
  colorOfPerson,
  customKindOf,
  customToolOf,
  itemLabel,
  kindNameOf,
  labelWithNames,
  namesBySelected,
  personArrow,
  pointerOf,
  sameValue,
  thicknessIn,
  toolNameOf,
  whiteboardPenChoices,
  whiteboardTools,
  type WhiteboardArrows,
  type WhiteboardColor,
  type WhiteboardConnector,
  type WhiteboardContent,
  type WhiteboardCustom,
  type WhiteboardCustomKind,
  type WhiteboardEnd,
  type WhiteboardForm,
  type WhiteboardFrame,
  type WhiteboardImage,
  type WhiteboardItem,
  type WhiteboardLine,
  type WhiteboardMenuAction,
  type WhiteboardNote,
  type WhiteboardPerson,
  type WhiteboardPoint,
  type WhiteboardShape,
  type WhiteboardStroke,
  type WhiteboardText,
  type WhiteboardTool,
} from "@culmen/core/engines/whiteboard";
import {
  readWhiteboard,
  whiteboardHandles,
  whiteboardPrimitive,
  type WhiteboardChangeDetails,
  type WhiteboardPrimitiveOptions,
  type WhiteboardView,
} from "@culmen/core/engines/whiteboard-primitive";
import type spec from "@culmen/core/specs/whiteboard";
import type { SpecProps } from "@culmen/core";
import {
  circleIcon,
  cropIcon,
  editIcon,
  imageIcon,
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
  type IconSource,
} from "@culmen/icons";
import { Dynamic, type JSX } from "@solidjs/web";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import {
  createMemo,
  createSignal,
  createUniqueId,
  deep,
  For,
  merge,
  omit,
  onCleanup,
  Show,
  untrack,
  type Component,
} from "solid-js";
import { Button } from "../button/button.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { WhiteboardMenuProps } from "./whiteboard-menu.tsx";

export type {
  WhiteboardArrows,
  WhiteboardChangeDetails,
  WhiteboardColor,
  WhiteboardConnector,
  WhiteboardContent,
  WhiteboardCustom,
  WhiteboardEnd,
  WhiteboardForm,
  WhiteboardFrame,
  WhiteboardImage,
  WhiteboardItem,
  WhiteboardLine,
  WhiteboardNote,
  WhiteboardPerson,
  WhiteboardPoint,
  WhiteboardShape,
  WhiteboardStroke,
  WhiteboardText,
  WhiteboardTool,
  WhiteboardView,
};

export interface WhiteboardKind extends WhiteboardCustomKind {
  icon?: IconSource;
  component(props: { item: WhiteboardCustom }): JSX.Element;
}

type WhiteboardSpecProps = SpecProps<typeof spec>;

export interface WhiteboardProps
  extends
    WhiteboardSpecProps,
    Omit<
      JSX.HTMLAttributes<HTMLDivElement>,
      "children" | "onSelectionChange" | keyof WhiteboardSpecProps
    > {
  kinds?: readonly WhiteboardKind[];
  board?: WhiteboardContent<WhiteboardItem>;
  defaultBoard?: WhiteboardContent<WhiteboardItem>;
  onBoardChange?: (
    board: WhiteboardContent<WhiteboardItem>,
    details: WhiteboardChangeDetails,
  ) => void;
  selection?: readonly string[];
  defaultSelection?: readonly string[];
  onSelectionChange?: (selection: string[], details: ChangeDetails) => void;
  view?: WhiteboardView;
  defaultView?: WhiteboardView;
  onViewChange?: (view: WhiteboardView, details: ChangeDetails) => void;
  tool?: WhiteboardTool;
  defaultTool?: WhiteboardTool;
  onToolChange?: (tool: WhiteboardTool, details: ChangeDetails) => void;
  resolveImage?: (src: string) => string | null;
  uploadImage?: (file: File) => Promise<string>;
  people?: readonly WhiteboardPerson[];
  onPointerChange?: (pointer: WhiteboardPoint | null) => void;
}

const toolIcons = {
  select: navigationIcon,
  note: notesIcon,
  text: typographyIcon,
  rectangle: squareIcon,
  ellipse: circleIcon,
  diamond: squareIcon,
  connector: arrowUpRightIcon,
  pen: editIcon,
  frame: cropIcon,
};

const noKinds: readonly WhiteboardKind[] = [];
const noPeople: readonly WhiteboardPerson[] = [];

const itself = { equals: sameValue };

export function Whiteboard(props: WhiteboardProps) {
  const { t, locale } = useMessages(whiteboardMessages);
  const merged = merge({ readOnly: false, kinds: noKinds }, props);
  const rest = omit(
    merged,
    "readOnly",
    "kinds",
    "board",
    "defaultBoard",
    "onBoardChange",
    "selection",
    "defaultSelection",
    "onSelectionChange",
    "view",
    "defaultView",
    "onViewChange",
    "tool",
    "defaultTool",
    "onToolChange",
    "resolveImage",
    "uploadImage",
    "people",
    "onPointerChange",
    "class",
  );
  const hintId = createUniqueId();
  const [own, setOwn] = createSignal<WhiteboardContent<WhiteboardItem>>(
    untrack(() => props.defaultBoard ?? { version: 1, objects: [] }),
  );
  const board = createMemo(() => deep(props.board ?? own()));
  const places = createMemo(() => readWhiteboard(board()).places);
  const positions = createMemo(
    () => new Map(readWhiteboard(board()).reading.map(({ id }, index) => [id, index + 1])),
  );

  const people = createMemo<readonly WhiteboardPerson[]>((last) =>
    keepEqual(last, deep(props.people ?? noPeople)),
  );
  const names = createMemo(() => namesBySelected(people()), itself);

  const [place, setPlace] = createSignal<WhiteboardMenuProps["place"] | null>(null);
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [Loaded, setLoaded] = createSignal<Component<WhiteboardMenuProps> | null>(null);
  let loading = false;
  const loadMenu = () => {
    if (loading) return;
    loading = true;
    void import("./whiteboard-menu.tsx").then(
      ({ WhiteboardMenu }) => setLoaded(() => WhiteboardMenu),
      () => {
        loading = false;
        setMenuOpen(false);
      },
    );
  };
  const openMenu = (anchor: HTMLElement | WhiteboardPoint) => {
    setPlace({ anchor });
    setMenuOpen(true);
    loadMenu();
  };

  const canvas = usePrimitive(
    whiteboardPrimitive,
    () =>
      ({
        board: board(),
        kinds: merged.kinds,
        readOnly: merged.readOnly,
        onBoardChange: (next, details) => {
          props.onBoardChange?.(next, attributeChange(details));
          if (!details.canceled) setOwn(() => next);
        },
        selection: props.selection,
        defaultSelection: untrack(() => props.defaultSelection),
        onSelectionChange: (selection, details) =>
          props.onSelectionChange?.(selection, attributeChange(details)),
        view: props.view,
        defaultView: untrack(() => props.defaultView),
        onViewChange: (view, details) => props.onViewChange?.(view, attributeChange(details)),
        tool: props.tool,
        defaultTool: untrack(() => props.defaultTool),
        onToolChange: (tool, details) => props.onToolChange?.(tool, attributeChange(details)),
        resolveImage: props.resolveImage,
        uploadImage: props.uploadImage,
        people: people(),
        onPointerChange: props.onPointerChange && ((pointer) => props.onPointerChange?.(pointer)),
        onMenu: ({ clientX: x, clientY: y }) => openMenu({ x, y }),
        label: (item, itemOf) => itemLabel(item, t, merged.kinds, itemOf),
        name: (item) => kindNameOf(item, t),
        message: (said) => {
          if (said.type === "placing")
            return t("whiteboard.placing", { tool: toolNameOf(said.tool, t, merged.kinds) });
          const { type, ...values } = said;
          return t(
            `whiteboard.${type}`,
            ("zoom" in values ? { zoom: Math.round(values.zoom * 100) } : values) as never,
          );
        },
      }) satisfies WhiteboardPrimitiveOptions,
  );
  const { api, instance, slot: useSlot } = canvas;
  const pick = () => {
    const { drawn, isPicture, editing, draft, selection, tool, coming } = instance.get();
    return { drawn, isPicture, editing, draft, selection, isPen: tool === "pen", coming };
  };
  const [shown, setShown] = createSignal<ReturnType<typeof pick>>(untrack(pick), {
    ownedWrite: true,
    equals: sameValue,
  });
  onCleanup(instance.subscribe(() => setShown(pick())));
  const drawn = createMemo(() => shown().drawn);
  const editing = createMemo(() => shown().editing);
  const uploading = createMemo(() => shown().coming.filter(({ status }) => status !== "failed"));
  const failed = createMemo(() => shown().coming.length - uploading().length);
  const selected = createMemo(
    () => shown().selection.flatMap((id) => places()[id] ?? []),
    itself as never,
  );
  const isLines = createMemo(() => selected().every(({ kind }) => kind === "connector"));
  const Line = (lineProps: {
    joined: { value: string; from?: string | undefined; to?: string | undefined };
  }) => {
    const reach = useSlot("reach", () => lineProps.joined, { class: "culmen-whiteboard__reach" });
    const line = useSlot("line", () => lineProps.joined, { class: "culmen-whiteboard__line" });
    return (
      <svg class="culmen-whiteboard__drawing" aria-hidden="true">
        <path {...reach} />
        <path {...line} />
      </svg>
    );
  };

  const Photo = (photoProps: { id: string; src: string }) => {
    const image = useSlot("image", () => ({ value: photoProps.id }), {
      class: "culmen-whiteboard__image",
    });
    return <img {...image} src={photoProps.src} alt="" draggable="false" />;
  };

  const Item = (itemProps: { id: string }) => {
    const item = createMemo(() => places()[itemProps.id], itself);
    const joined = createMemo(() => {
      const now = item();
      return now?.kind === "connector"
        ? { value: itemProps.id, from: now.from.object, to: now.to.object }
        : { value: itemProps.id };
    }, itself);
    const object = useSlot("object", joined, { class: "culmen-whiteboard__object" });
    const text = () => item()?.text;
    const address = createMemo(() => {
      const now = item();
      return now?.kind === "image" ? props.resolveImage?.(now.src) : undefined;
    });
    const label = createMemo(() => {
      const now = item();
      const mates = readWhiteboard(board()).groups.get(now?.group ?? "");
      return (
        now &&
        labelWithNames(
          itemLabel(now, t, merged.kinds, (id) => places()[id], mates),
          itemProps.id,
          names(),
          t,
          locale(),
        )
      );
    });
    const drawing = createMemo(() => {
      const now = item();
      return now?.kind === "custom" ? customKindOf(merged.kinds, now)?.component : undefined;
    });
    return (
      <Show when={item()}>
        {(now) => (
          <div
            {...object}
            role="option"
            aria-label={drawing() ? undefined : label()}
            aria-posinset={positions().get(itemProps.id)}
            aria-setsize={positions().size}
            data-object={itemProps.id}
            data-kind={now().kind}
            data-form={(now() as WhiteboardShape).form}
            data-color={(now() as WhiteboardNote).color}
          >
            <Show when={now().kind === "connector" || now().kind === "stroke"}>
              <Line joined={joined()} />
            </Show>
            <Show
              when={now().kind === "frame"}
              fallback={
                <Show
                  when={drawing()}
                  fallback={
                    <Show when={now().kind !== "stroke"}>
                      <Show when={address()}>
                        {(src) => <Photo id={itemProps.id} src={src()} />}
                      </Show>
                      <span class="culmen-whiteboard__text">
                        {text() || (now().kind === "image" ? kindNameOf(now(), t) : undefined)}
                      </span>
                    </Show>
                  }
                >
                  {(component) => (
                    <>
                      <span class="culmen-whiteboard__name">{label()}</span>
                      <div class="culmen-whiteboard__custom" inert>
                        <Dynamic component={component()} item={now() as WhiteboardCustom} />
                      </div>
                    </>
                  )}
                </Show>
              }
            >
              <span class="culmen-whiteboard__title" data-title="">
                {text() || kindNameOf(now(), t)}
              </span>
            </Show>
          </div>
        )}
      </Show>
    );
  };

  const Editor = (editorProps: { item: WhiteboardItem }) => {
    const editor = useSlot("editor", () => ({}), { class: "culmen-whiteboard__editor" });
    const field = useSlot("field", () => ({}), { class: "culmen-whiteboard__field" });
    return (
      <div
        {...editor}
        data-kind={editorProps.item.kind}
        data-form={(editorProps.item as WhiteboardShape).form}
        data-color={(editorProps.item as WhiteboardNote).color}
      >
        <div class="culmen-whiteboard__writing">
          <span class="culmen-whiteboard__measure" aria-hidden="true">
            {`${shown().draft}\u200b`}
          </span>
          <textarea
            {...field}
            rows={1}
            aria-label={
              editorProps.item.kind === "image"
                ? t("whiteboard.description")
                : t("whiteboard.edit", { kind: kindNameOf(editorProps.item, t) })
            }
            value={untrack(() => editorProps.item.text ?? "")}
          />
        </div>
      </div>
    );
  };

  const Handle = (handleProps: { side: (typeof whiteboardHandles)[number] }) => {
    const handle = useSlot("handle", () => ({ value: handleProps.side }), {
      class: "culmen-whiteboard__handle",
    });
    return (
      <Show
        when={handleProps.side === "se"}
        fallback={<span {...handle} data-side={handleProps.side} aria-hidden="true" />}
      >
        <button
          type="button"
          {...handle}
          data-side={handleProps.side}
          aria-label={t("whiteboard.resize")}
        />
      </Show>
    );
  };

  const End = (endProps: { side: "from" | "to" }) => {
    const end = useSlot("end", () => ({ value: endProps.side }), {
      class: "culmen-whiteboard__end",
    });
    return (
      <button
        type="button"
        {...end}
        data-end={endProps.side}
        aria-label={t(`whiteboard.${endProps.side}`)}
      />
    );
  };

  const Picture = () => {
    const picture = useSlot("picture", () => ({}), { class: "culmen-whiteboard__picture" });
    const lifted = useSlot("lifted", () => ({}), { class: "culmen-whiteboard__picture" });
    const inks = useSlot("inks", () => ({}), { class: "culmen-whiteboard__inks" });
    return (
      <>
        <canvas {...picture} aria-hidden="true" />
        <canvas {...lifted} aria-hidden="true" />
        <span {...inks} aria-hidden="true" />
      </>
    );
  };

  const Tool = (toolProps: { tool: WhiteboardTool; icon: IconSource }) => {
    const tool = useSlot("tool", () => ({ value: toolProps.tool }));
    return (
      <IconButton
        {...tool}
        class="culmen-whiteboard__tool"
        data-tool={toolProps.tool}
        size="sm"
        icon={toolProps.icon}
        aria-label={toolNameOf(toolProps.tool, t, merged.kinds)}
      />
    );
  };

  const PenChoice = (choiceProps: { value: string; label: string }) => {
    const choice = useSlot("pen", () => ({ value: choiceProps.value }), {
      class: "culmen-whiteboard__pen-choice",
    });
    return (
      <button
        {...choice}
        type="button"
        aria-label={choiceProps.label}
        data-color={colorIn(choiceProps.value)}
        data-thickness={thicknessIn(choiceProps.value)}
      />
    );
  };

  const AddImage = () => {
    const add = useSlot("addImage");
    return (
      <IconButton
        {...add}
        class="culmen-whiteboard__tool"
        size="sm"
        icon={imageIcon}
        aria-label={t("whiteboard.image")}
      />
    );
  };

  const Coming = () => (
    <For each={uploading()} keyed={(image) => image.id}>
      {(image) => (
        <img
          class="culmen-whiteboard__coming"
          src={image().preview}
          alt=""
          draggable="false"
          style={{
            transform: `translate(${image().x}px,${image().y}px)`,
            width: `${image().width}px`,
            height: `${image().height}px`,
          }}
        />
      )}
    </For>
  );

  const Outline = (outlineProps: { person: WhiteboardPerson }) => {
    const outline = useSlot("outline", () => ({ value: outlineProps.person.id }), {
      class: "culmen-whiteboard__outline",
    });
    return <path {...outline} data-color={colorOfPerson(outlineProps.person)} />;
  };

  const Person = (personProps: { person: WhiteboardPerson }) => {
    const person = useSlot("person", () => ({ value: personProps.person.id }), {
      class: "culmen-whiteboard__person",
    });
    return (
      <div
        {...person}
        data-color={colorOfPerson(personProps.person)}
        data-pointing={pointerOf(personProps.person) ? "" : undefined}
      >
        <svg class="culmen-whiteboard__arrow" viewBox="0 0 16 16">
          <path d={personArrow} />
        </svg>
        <span class="culmen-whiteboard__person-name">{personProps.person.name}</span>
      </div>
    );
  };

  const People = () => (
    <div class="culmen-whiteboard__people" aria-hidden="true">
      <svg class="culmen-whiteboard__outlines">
        <For each={people()} keyed={(person) => person.id}>
          {(person) => <Outline person={person()} />}
        </For>
      </svg>
      <For each={people()} keyed={(person) => person.id}>
        {(person) => <Person person={person()} />}
      </For>
    </div>
  );

  const Failed = () => {
    const retry = useSlot("retryImages");
    const dismiss = useSlot("dismissImages");
    return (
      <div class="culmen-whiteboard__notice">
        <span>{t("whiteboard.notUploaded", { count: failed() })}</span>
        <Button {...retry} size="sm" variant="ghost">
          {t("whiteboard.retry")}
        </Button>
        <Button {...dismiss} size="sm" variant="ghost">
          {t("whiteboard.dismiss")}
        </Button>
      </div>
    );
  };

  const group = useSlot("root", () => ({}), rest);
  const surface = useSlot("surface", () => ({}), { class: "culmen-whiteboard__surface" });
  const pane = useSlot("pane", () => ({}), { class: "culmen-whiteboard__pane" });
  const world = useSlot("world", () => ({}), { class: "culmen-whiteboard__world" });
  const objects = useSlot("objects", () => ({}), { class: "culmen-whiteboard__objects" });
  const guides = useSlot("guides", () => ({}), { class: "culmen-whiteboard__guide" });
  const newStroke = useSlot("newStroke", () => ({}), { class: "culmen-whiteboard__new-stroke" });
  const newLine = useSlot("newLine", () => ({}), { class: "culmen-whiteboard__new-line" });
  const lasso = useSlot("lasso", () => ({}), { class: "culmen-whiteboard__lasso" });
  const drawing = useSlot("new", () => ({}), { class: "culmen-whiteboard__new" });
  const selection = useSlot("selection", () => ({}), { class: "culmen-whiteboard__selection" });
  const undo = useSlot("undo");
  const redo = useSlot("redo");

  return (
    <div
      role="group"
      {...group}
      class={["culmen-whiteboard", merged.class]}
      data-read-only={merged.readOnly ? "" : undefined}
    >
      <span class="culmen-whiteboard__hint" id={hintId}>
        {t(merged.readOnly ? "whiteboard.readOnlyHint" : "whiteboard.hint")}
      </span>
      <Show when={!merged.readOnly}>
        <div class="culmen-whiteboard__tools" role="group" aria-label={t("whiteboard.tools")}>
          <For each={whiteboardTools}>{(tool) => <Tool tool={tool} icon={toolIcons[tool]} />}</For>
          <Show when={props.uploadImage}>
            <AddImage />
          </Show>
          <For each={merged.kinds} keyed={(kind) => kind.id}>
            {(kind) => (
              <Show when={kind().icon}>
                {(icon) => <Tool tool={customToolOf(kind())} icon={icon()} />}
              </Show>
            )}
          </For>
        </div>
        <Show when={shown().isPen}>
          <div class="culmen-whiteboard__pen" role="group" aria-label={t("whiteboard.toolPen")}>
            <For each={whiteboardPenChoices}>
              {(choice) => <PenChoice value={choice.value} label={t(choice.label)} />}
            </For>
          </div>
        </Show>
        <Show when={failed() > 0}>
          <Failed />
        </Show>
      </Show>
      <div {...surface}>
        <div {...pane}>
          <div {...world}>
            <Show when={shown().isPicture}>
              <Picture />
            </Show>
            <div
              {...objects}
              role="listbox"
              aria-multiselectable="true"
              aria-label={t("whiteboard.objects")}
              aria-describedby={hintId}
            >
              <For each={drawn()}>{(id) => <Item id={id} />}</For>
            </div>
            <Coming />
            <Show when={people().length > 0}>
              <People />
            </Show>
            <Show when={editing()} keyed>
              {(id) => <Show when={places()[id]}>{(item) => <Editor item={item()} />}</Show>}
            </Show>
          </div>
        </div>
        <svg class="culmen-whiteboard__guides" aria-hidden="true">
          <path {...guides} />
          <path {...newLine} />
          <path {...newStroke} />
        </svg>
        <div {...drawing} />
        <div {...lasso} />
        <Show when={selected().length > 0}>
          <div {...selection} data-connectors={isLines() ? "" : undefined}>
            <Show when={!merged.readOnly}>
              <Show
                when={isLines()}
                fallback={<For each={whiteboardHandles}>{(side) => <Handle side={side} />}</For>}
              >
                <Show when={selected().length === 1}>
                  <End side="from" />
                  <End side="to" />
                </Show>
              </Show>
              <IconButton
                class="culmen-whiteboard__menu"
                icon={moreHorizontalIcon}
                size="sm"
                variant="outline"
                tooltip={false}
                aria-label={t("whiteboard.actions")}
                aria-haspopup="menu"
                aria-expanded={menuOpen() ? "true" : "false"}
                onPointerEnter={loadMenu}
                onClick={(event) => openMenu(event.currentTarget)}
              />
            </Show>
          </div>
        </Show>
      </div>
      <Show when={board().objects.length === 0}>
        <div class="culmen-whiteboard__empty">
          <p class="culmen-whiteboard__empty-text">{t("whiteboard.empty")}</p>
          <Show when={!merged.readOnly}>
            <p class="culmen-whiteboard__empty-text">{t("whiteboard.emptyHint")}</p>
          </Show>
        </div>
      </Show>
      <div class="culmen-whiteboard__controls" role="group" aria-label={t("whiteboard.controls")}>
        <Show when={!merged.readOnly}>
          <IconButton {...undo} size="sm" icon={undoIcon} aria-label={t("whiteboard.undo")} />
          <IconButton {...redo} size="sm" icon={redoIcon} aria-label={t("whiteboard.redo")} />
        </Show>
        <IconButton
          size="sm"
          icon={zoomOutIcon}
          aria-label={t("whiteboard.zoomOut")}
          onClick={() => api.viewport.zoomBy(0.8)}
        />
        <IconButton
          size="sm"
          icon={zoomInIcon}
          aria-label={t("whiteboard.zoomIn")}
          onClick={() => api.viewport.zoomBy(1.25)}
        />
        <IconButton
          size="sm"
          icon={maximizeIcon}
          aria-label={t("whiteboard.fit")}
          onClick={(event) => api.fit(event)}
        />
      </div>
      <Show when={Loaded()}>
        {(Ready) => (
          <Show when={place()}>
            {(now) => (
              <Dynamic
                component={Ready()}
                place={now()}
                items={selected()}
                kinds={merged.kinds}
                groups={readWhiteboard(board()).groups}
                itemOf={(id: string) => places()[id]}
                onAct={(action: WhiteboardMenuAction, event: Event) => api.act(action, event)}
                onEdit={() => {
                  const [first] = selected();
                  if (first) api.startEditing(first.id);
                }}
                onRemove={(event: Event) => api.remove(instance.get().selection, event)}
                onClose={() => setMenuOpen(false)}
                finalFocus={api.focusAfterMenu}
              />
            )}
          </Show>
        )}
      </Show>
    </div>
  );
}

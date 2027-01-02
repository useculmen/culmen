import type { ChangeDetails } from "../../change.ts";
import { changeFrom } from "../../controls.ts";
import { keepEqual } from "../../keep-equal.ts";
import type { documentEditorMessages } from "../../messages/document-editor.ts";
import type { QuotedPassage } from "../../passages.ts";
import type { TranslateGroup } from "../../translate.ts";
import type {
  DocumentChange,
  DocumentChangeReason,
  DocumentCommand,
  DocumentComment,
  DocumentEditorHandle,
  DocumentEditorOptions,
  DocumentImage,
  DocumentPerson,
  DocumentPlace,
  DocumentState,
} from "../document/contract.ts";
import type { SharedPeople, SharedText } from "../together/index.ts";
import { personHue } from "../../person-hue.ts";

export interface DocumentSessionContent {
  value?: string | undefined;
  defaultValue?: string | undefined;
  shared?: SharedText | undefined;
  people?: SharedPeople<DocumentPlace> | undefined;
  readOnly?: boolean | undefined;
  changes?: readonly DocumentChange[] | undefined;
  comments?: readonly DocumentComment[] | undefined;
  currentComment?: string | null | undefined;
}

export interface DocumentSessionOptions extends DocumentSessionContent {
  resolveImage?: ((src: string) => string | null) | undefined;
  uploadImage?: ((file: File) => Promise<string>) | undefined;
  onValueChange?:
    | ((value: string, details: ChangeDetails<DocumentChangeReason>) => void)
    | undefined;
  onKeep?: ((ids: readonly string[], details: ChangeDetails) => void) | undefined;
  onUndo?: ((ids: readonly string[], details: ChangeDetails) => void) | undefined;
  onComment?: ((passage: QuotedPassage, details: ChangeDetails) => void) | undefined;
  onCommentPress?: ((id: string, details: ChangeDetails) => void) | undefined;
  onCommentsChange?: ((comments: readonly DocumentComment[]) => void) | undefined;
}

export interface DocumentSessionHost {
  options: () => DocumentSessionOptions;
  t: TranslateGroup<typeof documentEditorMessages>;
}

export interface DocumentReview {
  change: DocumentChange;
  index: number;
  total: number;
  isPlaced: boolean;
  hasPlaced: boolean;
}

export interface DocumentPanel {
  anchor: HTMLElement;
  isOpen: boolean;
}

export interface DocumentImagePanel extends DocumentPanel {
  file: File | undefined;
  turn: number;
}

export interface DocumentSessionState {
  isLoaded: boolean;
  handle: DocumentEditorHandle | undefined;
  text: DocumentState | undefined;
  review: DocumentReview | undefined;
  link: DocumentPanel | undefined;
  image: DocumentImagePanel | undefined;
}

type Start = (handle: DocumentEditorHandle) => void;

const noChanges: readonly DocumentChange[] = [];
const noPeople: readonly DocumentPerson[] = [];
const noComments: readonly DocumentComment[] = [];

export function createDocumentSession({ options, t }: DocumentSessionHost) {
  const listeners = new Set<() => void>();
  const waiting: Start[] = [];
  let content: DocumentSessionContent = options();
  let changes = content.changes ?? noChanges;
  let comments = content.comments ?? noComments;
  let create: ((options: DocumentEditorOptions) => DocumentEditorHandle) | undefined;
  let handle: DocumentEditorHandle | undefined;
  let root: HTMLElement | null = null;
  let linkButton: HTMLElement | null = null;
  let files: readonly File[] = [];
  let typed: string | undefined;
  let chosen: string | undefined;
  let isReadOnly = false;
  let isMounted = false;
  let isLoading = false;
  let isFollowing = false;
  let isSyncing = false;
  let hasNews = false;
  let people = noPeople;
  let told: DocumentPlace | null = null;
  let stops: (() => void)[] = [];
  let hasRunFromMenu = false;
  let barSizes: ResizeObserver | undefined;

  const value = () =>
    content.shared?.read() ?? content.value ?? typed ?? content.defaultValue ?? "";
  const ready = () => (isMounted ? handle : undefined);
  const field = () => root?.querySelector<HTMLElement>(".culmen-document-editor__field") ?? null;

  const inOrder = () => {
    const placed = state.text?.placed ?? [];
    const place = ({ id }: DocumentChange) => {
      const at = placed.indexOf(id);
      return at === -1 ? placed.length : at;
    };
    return changes.toSorted((a, b) => place(a) - place(b));
  };
  const isPlaced = (id: string) => state.text?.placed.includes(id) ?? false;
  const reviewed = (): DocumentReview | undefined => {
    const list = inOrder();
    const last = state.review;
    const found = [chosen, last?.change.id]
      .map((id) => list.findIndex((change) => change.id === id))
      .find((index) => index !== -1);
    const index = found ?? Math.min(last?.index ?? 0, list.length - 1);
    const change = list[index];
    return (
      change && {
        change,
        index,
        total: list.length,
        isPlaced: isPlaced(change.id),
        hasPlaced: list.some(({ id }) => isPlaced(id)),
      }
    );
  };

  let state: DocumentSessionState = {
    isLoaded: false,
    handle: undefined,
    text: undefined,
    review: undefined,
    link: undefined,
    image: undefined,
  };
  state.review = reviewed();

  const set = (part: Partial<DocumentSessionState>) => {
    const next = { ...state, ...part };
    const names = Object.keys(part) as (keyof DocumentSessionState)[];
    if (names.every((name) => next[name] === state[name])) return;
    state = next;
    for (const listener of listeners) listener();
  };
  const setText = (next: DocumentState) => {
    const text = keepEqual(state.text, next);
    if (text === state.text) return;
    state = { ...state, text };
    const review = keepEqual(state.review, reviewed());
    state = { ...state, review };
    for (const listener of listeners) listener();
  };
  const setReview = () => set({ review: keepEqual(state.review, reviewed()) });

  const syncPeople = (shown: DocumentEditorHandle) => {
    const { shared, people: there } = content;
    if (!shared || !there) {
      if (people.length > 0) shown.setPeople((people = noPeople));
      return;
    }
    if (shown.value() !== shared.read()) return;
    const found = there.others().flatMap(({ key, id, name, place }): DocumentPerson[] => {
      const anchor = place && shared.offsetOf(place.anchor);
      const head = place && shared.offsetOf(place.head);
      return anchor === null || head === null
        ? []
        : [
            {
              key,
              name: name ?? id,
              hue: personHue(id),
              spot: place!.head,
              anchor,
              head,
            },
          ];
    });
    people = keepEqual(people, found);
    shown.setPeople(people);
    const place = shown.place();
    const isTold =
      told &&
      shared.offsetOf(told.anchor) === place?.anchor &&
      shared.offsetOf(told.head) === place?.head;
    if (!place || isTold) return;
    told = { anchor: shared.placeAt(place.anchor), head: shared.placeAt(place.head) };
    there.moveTo(told);
  };

  const sync = () => {
    const shown = ready();
    if (!shown) return;
    shown.setContent(value(), comments, content.currentComment ?? null);
    const readOnly = content.readOnly ?? false;
    if (readOnly !== isReadOnly) shown.setReadOnly(readOnly);
    isReadOnly = readOnly;
    shown.setChanges(changes, state.review?.change.id ?? null);
    syncPeople(shown);
    if (!hasNews) return;
    hasNews = false;
    shown.refresh();
  };
  const syncSoon = () => {
    if (isSyncing) return;
    isSyncing = true;
    queueMicrotask(() => {
      isSyncing = false;
      sync();
    });
  };

  const listen = () => {
    for (const stop of stops) stop();
    const { shared, people: there } = content;
    stops = [
      shared?.subscribe(() => {
        hasNews = true;
        syncSoon();
      }),
      there?.subscribe(syncSoon),
    ].filter((stop) => stop !== undefined);
  };

  const load = () => {
    if (isLoading) return;
    isLoading = true;
    import("../document/index.ts").then(
      (engine) => {
        create = engine.createDocumentEditor;
        set({ isLoaded: true });
      },
      () => {
        isLoading = false;
      },
    );
  };
  const whenReady = (start: Start) => {
    const now = ready();
    if (now) return start(now);
    waiting.push(start);
    load();
  };

  const run = (command: DocumentCommand, event: Event | undefined) =>
    whenReady((shown) => {
      shown.run(command, event);
      if (!root?.contains(document.activeElement)) shown.focus();
    });

  const caretPart = () => {
    const { anchorNode } = getSelection() ?? {};
    const text = anchorNode?.parentElement?.closest<HTMLElement>(
      "p, h1, h2, h3, h4, h5, h6, td, th",
    );
    return text && field()?.contains(text) ? text : linkButton;
  };
  const openLink = () => {
    const anchor = caretPart();
    if (anchor) set({ link: { anchor, isOpen: true } });
  };
  const closeLink = () => {
    if (!state.link?.isOpen) return;
    set({ link: { anchor: linkButton ?? state.link.anchor, isOpen: false } });
  };
  const showFiles = (next: readonly File[]) => {
    const turn = state.image?.turn ?? 0;
    const file = next[0];
    files = next;
    return { file, turn: file === state.image?.file ? turn : turn + 1 };
  };
  const openImage = (added: readonly File[] = []) => {
    const anchor = caretPart();
    if (anchor) set({ image: { anchor, isOpen: true, ...showFiles(added) } });
  };
  const closeImage = () => {
    if (!state.image?.isOpen) return;
    set({
      image: { ...state.image, anchor: linkButton ?? state.image.anchor, isOpen: false },
    });
  };

  const comment = (event: Event | undefined) => {
    const passage = ready()?.passage();
    const { onComment } = options();
    if (!onComment || !passage) return false;
    onComment(passage, changeFrom("press", event));
    return true;
  };

  const choose = (id: string | undefined) => {
    chosen = id;
    setReview();
    sync();
  };
  const decided = (all: boolean) => {
    if (all) return inOrder().map(({ id }) => id);
    return state.review ? [state.review.change.id] : [];
  };

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    read: () => state,
    attach: (element: HTMLElement | null) => {
      root = element;
    },
    attachBars: (bars: HTMLElement | null) => {
      barSizes?.disconnect();
      if (!bars) return;
      barSizes = new ResizeObserver(() =>
        root?.style.setProperty("--bars-height", `${bars.offsetHeight}px`),
      );
      barSizes.observe(bars);
    },
    attachLink: (button: HTMLElement | null) => {
      linkButton = button;
    },
    field,
    load,
    follow: (next: DocumentSessionContent) => {
      const isOther = next.shared !== content.shared || next.people !== content.people;
      if (isOther && told) content.people?.moveTo(null);
      if (isOther) told = null;
      content = next;
      if (isOther && isMounted) listen();
      changes = keepEqual(changes, next.changes ?? noChanges);
      comments = keepEqual(comments, next.comments ?? noComments);
      setReview();
      sync();
    },
    mount: (element: HTMLElement) => {
      if (handle) handle.restore();
      else {
        isReadOnly = content.readOnly ?? false;
        handle = create!({
          field: element,
          value: value(),
          readOnly: isReadOnly,
          shared: () => content.shared,
          taskLabel: (checked) => t(checked ? "documentEditor.done" : "documentEditor.toDo"),
          commentLabel: () => t("documentEditor.commented"),
          onChange: (next, details, from) => {
            options().onValueChange?.(next, details);
            if (!details.canceled) {
              typed = next;
              content.shared?.write(next, { from });
            }
            syncSoon();
          },
          onState: (text) => {
            setText(text);
            syncSoon();
          },
          onChangePress: choose,
          resolveImage: (src) => options().resolveImage?.(src) ?? null,
          onImages: (added) => {
            if (!options().uploadImage || options().readOnly) return false;
            openImage(added);
            return true;
          },
          onImagePress: () => openImage(),
          onLink: openLink,
          onLeave: () => {
            const first = root?.querySelector<HTMLElement>(
              '.culmen-document-editor__toolbar [tabindex="0"]',
            );
            first?.focus();
            return Boolean(first);
          },
          onCommentKey: comment,
          onCommentPress: (id, event) => options().onCommentPress?.(id, changeFrom("press", event)),
          onCommentsChange: (next) => options().onCommentsChange?.(next),
        });
      }
      isMounted = true;
      listen();
      sync();
      set({ handle });
      for (const start of waiting.splice(0)) start(handle);
      return () => {
        isMounted = false;
        for (const stop of stops.splice(0)) stop();
        told = null;
        content.people?.moveTo(null);
        handle!.destroy();
      };
    },
    focus: () => whenReady((shown) => shown.focus()),
    focusField: () => field()?.focus(),
    run,
    runFromMenu: (command: DocumentCommand, event: Event | undefined) => {
      hasRunFromMenu = true;
      run(command, event);
    },
    menuFocus: () => {
      const target = hasRunFromMenu ? field() : null;
      hasRunFromMenu = false;
      return target;
    },
    comment,
    openLink,
    closeLink,
    applyLink: (href: string | null, event: Event) =>
      ready()?.run({ type: "link", href }, event) ?? false,
    openImage: () => openImage(),
    closeImage,
    applyImage: (image: DocumentImage, event: Event) => {
      if (!ready()?.run({ type: "image", ...image }, event)) return false;
      const isLast = files.length <= 1;
      if (state.image) set({ image: { ...state.image, ...showFiles(files.slice(1)) } });
      if (isLast) closeImage();
      return true;
    },
    step: (by: -1 | 1) => {
      const list = inOrder();
      const next = list[((state.review?.index ?? 0) + by + list.length) % list.length];
      isFollowing = true;
      choose(next?.id);
    },
    keep: (all: boolean, event: Event) => {
      isFollowing = true;
      const { onKeep } = options();
      ready()?.keep(decided(all).filter(isPlaced), event, (applied, details) =>
        onKeep?.(applied, details),
      );
    },
    undo: (all: boolean, event: Event) => {
      isFollowing = true;
      options().onUndo?.(decided(all), changeFrom("press", event));
    },
    arrive: (id: string | null) => {
      if (!isFollowing) return;
      isFollowing = false;
      if (id !== null) ready()?.showChange(id);
      else if (document.activeElement === document.body) field()?.focus();
    },
  };
}

export type DocumentSession = ReturnType<typeof createDocumentSession>;

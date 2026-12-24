import {
  artifactKey,
  createScrollPlaces,
  versionToShow,
  type ArtifactPlace,
  type ArtifactRow,
  type ArtifactShown,
} from "@culmen/core";

const focusable =
  'a[href], button:enabled, input:enabled, select:enabled, textarea:enabled, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

const focusableBefore = (element: HTMLElement) =>
  [...document.querySelectorAll<HTMLElement>(focusable)]
    .filter((other) => element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_PRECEDING)
    .toReversed();

export function createPanelPlaces() {
  const places = new Map<string, ArtifactPlace & { key: string }>();
  const scroll = createScrollPlaces();
  let knownIds: readonly string[] = [];
  let viewport: HTMLElement | undefined;
  let focused: HTMLElement | undefined;
  let opener: HTMLElement | undefined;

  const isReading = (key: string) => {
    if (!viewport) return false;
    const active = document.activeElement;
    const selection = document.getSelection();
    return (
      scroll.isAway(key) ||
      (active !== viewport && viewport.contains(active)) ||
      (selection !== null && !selection.isCollapsed && viewport.contains(selection.anchorNode))
    );
  };

  return {
    versionFor: (row: ArtifactRow | undefined) => {
      if (!row) return null;
      const place = places.get(row.id);
      return versionToShow(row, place && { ...place, reading: scroll.isAway(place.key) });
    },
    hasLeft: (id: string | null, ids: readonly string[]) => {
      const before = knownIds;
      knownIds = ids;
      return id !== null && before.includes(id) && !ids.includes(id);
    },
    show: (row: ArtifactRow, shown: ArtifactShown, newest: number | null) => {
      const key = artifactKey(shown);
      const last = places.get(shown.id);
      scroll.show(key);
      places.set(shown.id, { version: shown.version, newest, key, reading: false });
      if (!last || last.version !== shown.version || last.newest === newest) return null;
      const next = versionToShow(row, { ...last, reading: isReading(key) });
      return next === shown.version ? null : next;
    },
    attach: (frame: HTMLElement, content: HTMLElement) => {
      viewport = frame;
      const detach = scroll.attach(frame, content);
      return () => {
        detach();
        viewport = undefined;
      };
    },
    focusIn: (root: Element, target: Element, from: EventTarget | null) => {
      if (!root.contains(target)) return;
      if (from instanceof HTMLElement && !root.contains(from)) opener = from;
      focused = target as HTMLElement;
    },
    focusOut: (root: Element, next: EventTarget | null) => {
      if (next instanceof Element && !root.contains(next)) focused = undefined;
    },
    keepFocus: (root: HTMLElement) => {
      const lost = focused;
      if (!lost || lost.isConnected) return;
      queueMicrotask(() => {
        if (document.activeElement !== document.body) return;
        const target = viewport ?? root.querySelector<HTMLElement>(".culmen-artifact-panel__empty");
        target?.focus({ preventScroll: true });
      });
    },
    returnFocus: (root: HTMLElement) => {
      if (!root.contains(document.activeElement)) return;
      const targets = [opener, ...focusableBefore(root)];
      focused = undefined;
      queueMicrotask(() => {
        if (document.activeElement !== document.body) return;
        targets.find((target) => target?.isConnected && target.checkVisibility())?.focus();
      });
    },
  };
}

export type PanelPlaces = ReturnType<typeof createPanelPlaces>;

import type { CommentPlaces } from "@culmen/core";
import type { WhiteboardArea, WhiteboardSize } from "@culmen/core/engines/whiteboard";

export interface View {
  x: number;
  y: number;
  zoom: number;
}

const margin = 48;

export const viewOf = (area: WhiteboardArea, size: WhiteboardSize, view: View): View => {
  const left = view.x + area.x * view.zoom;
  const top = view.y + area.y * view.zoom;
  const isShown =
    left >= 0 &&
    top >= 0 &&
    left + area.width * view.zoom <= size.width &&
    top + area.height * view.zoom <= size.height;
  if (isShown || size.width === 0) return view;
  const zoom = Math.min(
    view.zoom,
    (size.width - 2 * margin) / Math.max(area.width, 1),
    (size.height - 2 * margin) / Math.max(area.height, 1),
  );
  return {
    zoom,
    x: size.width / 2 - (area.x + area.width / 2) * zoom,
    y: size.height / 2 - (area.y + area.height / 2) * zoom,
  };
};

interface BoardPlacesOptions {
  element: () => HTMLElement | undefined;
  view: () => View;
  areaOf: (id: string) => WhiteboardArea | undefined;
  reveal: (id: string) => void;
}

export const createBoardPlaces = ({ element, view, areaOf, reveal }: BoardPlacesOptions) => {
  const listeners = new Set<() => void>();
  const tell = () => {
    for (const listener of listeners) listener();
  };
  const places: CommentPlaces = {
    boxOf: (_, target) => {
      const root = element();
      const area = target === undefined ? undefined : areaOf(target);
      if (!root?.checkVisibility() || !area) return null;
      const { x, y, zoom } = view();
      const edges = root.getBoundingClientRect();
      const left = edges.left + x + area.x * zoom;
      const top = edges.top + y + area.y * zoom;
      return { left, top, right: left + area.width * zoom, bottom: top + area.height * zoom };
    },
    reveal: (_, target) => {
      if (target !== undefined) reveal(target);
    },
    watch: (moved) => {
      listeners.add(moved);
      const sizes = new ResizeObserver(moved);
      const root = element();
      if (root) sizes.observe(root);
      return () => {
        listeners.delete(moved);
        sizes.disconnect();
      };
    },
  };
  return { places, tell };
};

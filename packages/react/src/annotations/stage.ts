import {
  keepEqual,
  passageBoxes,
  placePassageControl,
  selectedPassage,
  watchPassages,
  type MarkedPassage,
  type Passage,
  type PassageBox,
  type PassageWatch,
} from "@culmen/core";

export interface Mark {
  id: string | undefined;
  boxes: readonly PassageBox[];
}

interface StageParts {
  content: HTMLElement;
  origin: HTMLElement;
  header: HTMLElement;
  canPick: () => boolean;
}

export function createStage() {
  const listeners = new Set<() => void>();
  let parts: StageParts | undefined;
  let control: HTMLElement | undefined;
  let watch: PassageWatch | undefined;
  let text: string | undefined;
  let picked: Passage | null = null;
  let wanted: readonly MarkedPassage[] = [];
  let marks: readonly Mark[] = [];

  const notify = () => {
    for (const listener of listeners) listener();
  };

  const placeControl = () => {
    if (parts && control && picked)
      placePassageControl(control, parts.content, parts.origin, picked);
  };

  const pick = (passage: Passage | null) => {
    const next = keepEqual(picked, passage);
    if (next === picked) return;
    picked = next;
    notify();
    placeControl();
  };

  const measure = () => {
    if (!parts) return;
    const { content, origin } = parts;
    const next = keepEqual(
      marks,
      wanted.map(({ id, passage }) => ({ id, boxes: passageBoxes(content, passage, origin) })),
    );
    if (next !== marks) {
      marks = next;
      notify();
    }
    placeControl();
  };

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    text: () => text,
    marks: () => marks,
    picked: () => picked,
    isPicked: () => picked !== null,
    attach: (given: StageParts) => {
      parts = given;
      const read = () => {
        if (text === given.content.textContent) return;
        text = given.content.textContent;
        notify();
      };
      watch = watchPassages(given.content, {
        isControl: (target) => given.header.contains(target) || !!control?.contains(target),
        onText: read,
        onMeasure: measure,
        onSelection: () => {
          if (given.canPick()) pick(selectedPassage(given.content));
        },
      });
      read();
      return watch.stop;
    },
    attachControl: (element: HTMLElement | null) => {
      control = element ?? undefined;
      placeControl();
      return () => {
        control = undefined;
      };
    },
    mark: (passages: readonly MarkedPassage[]) => {
      wanted = passages;
      if (text !== undefined) watch?.measureSoon();
    },
    release: () => {
      watch?.release();
      pick(null);
      getSelection()?.removeAllRanges();
    },
  };
}

export type Stage = ReturnType<typeof createStage>;

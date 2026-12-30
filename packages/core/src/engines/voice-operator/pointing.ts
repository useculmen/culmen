import { isSameReference, type Reference } from "../../reference.ts";

export interface PointedThing {
  reference: Reference;
  element: Element;
}

export interface PointedMoment {
  reference: Reference;
  element?: Element;
  by: "rest" | "press" | "focus" | "app";
  from: number;
  to?: number;
}

export interface PointingOptions {
  thingAt: (element: Element) => PointedThing | undefined;
  now?: () => number;
}

export interface Pointing {
  start: () => () => void;
  point: (references: readonly Reference[]) => void;
  moments: () => readonly PointedMoment[];
  mark: (moments: readonly PointedMoment[]) => void;
  now: () => number;
}

const pointedAttribute = "data-culmen-pointed";

const restTime = 200;

const mostMoments = 200;

const isPassing = ({ by, from, to }: PointedMoment, now: number) =>
  (by === "rest" || by === "focus") && (to ?? now) - from < restTime;

export const createPointing = ({
  thingAt,
  now = () => performance.now(),
}: PointingOptions): Pointing => {
  let moments: PointedMoment[] = [];
  let users = 0;
  let marked: readonly Element[] = [];
  let stopListening: (() => void) | undefined;

  const add = (moment: PointedMoment) => {
    moments = [...moments.filter((last) => !isPassing(last, now())), moment].slice(-mostMoments);
  };

  const leave = (by: PointedMoment["by"]) => {
    const at = now();
    moments = moments.map((moment) =>
      moment.by === by && moment.to === undefined ? { ...moment, to: at } : moment,
    );
  };

  const arrive = (by: "rest" | "focus", target: EventTarget | null) => {
    const thing = target instanceof Element ? thingAt(target) : undefined;
    const last = moments.findLast((moment) => moment.by === by && moment.to === undefined);
    if (last && thing && isSameReference(last.reference, thing.reference)) return;
    leave(by);
    if (thing) add({ ...thing, by, from: now() });
  };

  const press = (target: EventTarget | null) => {
    const thing = target instanceof Element ? thingAt(target) : undefined;
    const at = now();
    if (thing) add({ ...thing, by: "press", from: at, to: at });
  };

  const mark: Pointing["mark"] = (shown) => {
    for (const element of marked) element.removeAttribute(pointedAttribute);
    marked = shown.flatMap(({ element }) => element ?? []);
    for (const element of marked) element.setAttribute(pointedAttribute, "");
  };

  const listen = () => {
    const listening = new AbortController();
    const options = { capture: true, passive: true, signal: listening.signal };
    document.addEventListener(
      "pointerover",
      ({ target, pointerType }) => {
        if (pointerType !== "touch") arrive("rest", target);
      },
      options,
    );
    document.addEventListener("pointerdown", ({ target }) => press(target), options);
    document.documentElement.addEventListener("pointerleave", () => leave("rest"), {
      passive: true,
      signal: listening.signal,
    });
    document.addEventListener(
      "focusin",
      ({ target }) => {
        const isByKey = target instanceof Element && target.matches(":focus-visible");
        arrive("focus", isByKey ? target : null);
      },
      options,
    );
    document.addEventListener("focusout", () => leave("focus"), options);
    return () => listening.abort();
  };

  return {
    start: () => {
      users += 1;
      stopListening ??= listen();
      let isOver = false;
      return () => {
        if (isOver) return;
        isOver = true;
        users -= 1;
        if (users > 0) return;
        stopListening?.();
        stopListening = undefined;
        moments = [];
        mark([]);
      };
    },
    point: (references) => {
      const at = now();
      for (const reference of references) add({ reference, by: "app", from: at, to: at });
    },
    moments: () => moments.filter((moment) => !isPassing(moment, now())),
    mark,
    now,
  };
};

import { keepEqual } from "../../keep-equal.ts";
import { personHue } from "../../person-hue.ts";
import type { SharedPeople } from "./index.ts";

export interface ShownPerson {
  key: string;
  name: string;
  hue: string;
}

export type ShownPeople = Readonly<Record<string, readonly ShownPerson[]>>;

export const nobody: ShownPeople = {};

export const peopleAt = (shown: ShownPeople, key: string) =>
  Object.hasOwn(shown, key) ? shown[key] : undefined;

export const namesOf = (people: readonly ShownPerson[]) =>
  people.map(({ name }) => name).join(", ");

export interface PresenceOptions<Place> {
  keyOf: (place: Place) => unknown;
  placeAt: (key: string) => Place;
  keyAt: (element: Element) => string | null | undefined;
}

export const createPresence = <Place>(
  people: SharedPeople<Place>,
  { keyOf, placeAt, keyAt }: PresenceOptions<Place>,
) => {
  let shown = nobody;
  let focused: string | null = null;
  let held: Element | null = null;
  let opened: string | null = null;
  let told: string | null = null;

  const tell = () => {
    const key = focused ?? opened;
    if (key === told) return;
    told = key;
    people.moveTo(key === null ? null : placeAt(key));
  };
  const focusOn = (target: EventTarget | null) => {
    held = target instanceof Element ? target : null;
    focused = (held && keyAt(held)) ?? null;
    tell();
  };

  return {
    read: (): ShownPeople => {
      const byKey = new Map<string, ShownPerson[]>();
      for (const { key, id, name, place } of people.others()) {
        const at = place && keyOf(place);
        if (typeof at === "string")
          byKey.set(at, [...(byKey.get(at) ?? []), { key, name: name ?? id, hue: personHue(id) }]);
      }
      shown = keepEqual(shown, Object.fromEntries(byKey));
      return shown;
    },
    subscribe: people.subscribe,
    open: (key: string | undefined) => {
      opened = key ?? null;
      tell();
    },
    follow: (root: HTMLElement) => {
      const enter = ({ target }: FocusEvent) => focusOn(target);
      const leave = ({ relatedTarget }: FocusEvent) => focusOn(relatedTarget);
      const { activeElement } = root.ownerDocument;
      focusOn(root.contains(activeElement) ? activeElement : null);
      const watch = new MutationObserver(() => {
        if (held && !root.contains(held)) focusOn(null);
      });
      watch.observe(root, { childList: true, subtree: true });
      root.addEventListener("focusin", enter);
      root.addEventListener("focusout", leave);
      return () => {
        watch.disconnect();
        root.removeEventListener("focusin", enter);
        root.removeEventListener("focusout", leave);
        opened = null;
        focusOn(null);
      };
    },
  };
};

export type Presence = ReturnType<typeof createPresence>;

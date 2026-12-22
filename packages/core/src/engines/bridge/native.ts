import { createChange, definePrimitive } from "@ui-sdk/core";
import { bind } from "@ui-sdk/core/renderer";
import type { ChangeSource } from "../../change.ts";
import { isAccepted } from "../../change-hooks.ts";

type Control = HTMLElement & { type?: string };

interface Kind {
  name: string;
  key?: "value" | "checked";
  type?: "string" | "number" | "boolean";
  lacks?: (root: Control, value: never) => boolean;
  read: (root: Control) => unknown;
  extra?: (root: Control) => Record<string, unknown>;
  write?: (root: Control, value: never) => void;
}

export interface Attached {
  id: string;
  isCurrent: () => boolean;
  read: () => unknown;
  restore: (value: unknown) => Promise<string | undefined>;
  refresh: (source: ChangeSource) => void;
  detach: () => void;
}

const textTypes = new Set(["text", "search", "email", "tel", "url", "password", "date", "time"]);

const send = (element: Element, ...types: readonly string[]) => {
  for (const type of types)
    element.dispatchEvent(
      type === "change"
        ? new Event(type, { bubbles: true })
        : new InputEvent(type, { bubbles: true, composed: true }),
    );
};

const setNative = (element: HTMLElement, value: string) => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value")!.set!.call(
    element,
    value,
  );
};

const type = (element: HTMLElement, value: string) => {
  send(element, "beforeinput");
  setNative(element, value);
  send(element, "input", "change");
};

const radios = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
];

const isTurnedOff = (element: HTMLElement) =>
  element.matches(":disabled") ||
  (element.matches('[role="radiogroup"]') &&
    radios(element).every((input) => input.matches(":disabled")));

const labelOf = (input: HTMLInputElement) =>
  document.getElementById(input.getAttribute("aria-labelledby") ?? "")?.textContent?.trim() ||
  input.labels?.[0]?.textContent?.trim() ||
  input.getAttribute("aria-label") ||
  input.value;

const numberOf = (text: string) => (text === "" ? undefined : Number(text));

const kinds = {
  button: { name: "button", read: () => undefined },
  checkbox: {
    name: "checkbox",
    key: "checked",
    type: "boolean",
    read: (root) => (root as HTMLInputElement).checked,
    write: (root, value: boolean) => {
      if ((root as HTMLInputElement).checked !== value) root.click();
    },
  },
  radio: {
    name: "radio-group",
    key: "value",
    type: "string",
    lacks: (root, value: string) => !radios(root).some((input) => input.value === value),
    read: (root) => radios(root).find(({ checked }) => checked)?.value ?? null,
    extra: (root) => ({
      items: radios(root).map((input) => ({
        value: input.value,
        label: labelOf(input),
        disabled: isTurnedOff(input),
      })),
    }),
    write: (root, value: string) =>
      radios(root)
        .find((input) => input.value === value)
        ?.click(),
  },
  select: {
    name: "native-select",
    key: "value",
    type: "string",
    lacks: (root, value: string) =>
      ![...(root as HTMLSelectElement).options].some((option) => option.value === value),
    read: (root) => (root as HTMLSelectElement).value,
    extra: (root) => ({
      items: [...(root as HTMLSelectElement).options]
        .filter(({ hidden }) => !hidden)
        .map(({ value, text, disabled }) => ({ value, label: text, disabled })),
    }),
    write: (root, value: string) => {
      setNative(root, value);
      send(root, "input", "change");
    },
  },
  range: {
    name: "slider",
    key: "value",
    type: "number",
    lacks: (root, value: number) => {
      const { min, max } = root as HTMLInputElement;
      return value < (numberOf(min) ?? 0) || value > (numberOf(max) ?? 100);
    },
    read: (root) => (root as HTMLInputElement).valueAsNumber,
    extra: (root) => {
      const { min, max, step } = root as HTMLInputElement;
      return { min: numberOf(min) ?? 0, max: numberOf(max) ?? 100, step: numberOf(step) ?? 1 };
    },
    write: (root, value: number) => type(root, String(value)),
  },
  text: {
    name: "text-field",
    key: "value",
    type: "string",
    read: (root) => (root as HTMLInputElement).value,
    extra: (root) => ({ readOnly: (root as HTMLInputElement).readOnly }),
    write: (root, value: string) => type(root, value),
  },
} as const satisfies Record<string, Kind>;

type KindName = keyof typeof kinds;

const kindOf = (element: Element): KindName | undefined => {
  if (element.hasAttribute("data-slot")) return undefined;
  if (element.matches("button")) return "button";
  if (element.matches("select")) return "select";
  if (element.matches("textarea")) return "text";
  if (element.matches('[role="radiogroup"]'))
    return radios(element as HTMLElement).length > 0 ? "radio" : undefined;
  if (!(element instanceof HTMLInputElement)) return undefined;
  if (element.type === "checkbox" || element.type === "range") return element.type;
  return textTypes.has(element.type) ? "text" : undefined;
};

const componentName = (element: Element, kind: KindName) => {
  const names = [...element.classList].map((name) =>
    /^culmen-([a-z0-9-]+?)(?:__(input))?$/.exec(name),
  );
  return names.findLast((match) => match !== null)?.[1] ?? kinds[kind].name;
};

let writing = false;

export const isWriting = () => writing;

const refusal = "The app refused this change.";

const setControl = (element: Control, kind: Kind, value: never) => {
  const before = kind.read(element);
  writing = true;
  try {
    const accepted = isAccepted(() => kind.write?.(element, value));
    return accepted || !Object.is(kind.read(element), before);
  } finally {
    writing = false;
  }
};

const problemWith = (element: Control, kind: Kind, value: unknown) => {
  if (isTurnedOff(element) || (element as HTMLInputElement).readOnly)
    return "This control cannot be changed now.";
  if ((element as HTMLInputElement).indeterminate)
    return "Only some of the options this controls are on. Set them one by one.";
  if (typeof value !== kind.type)
    return `This control takes a ${kind.type}, not ${JSON.stringify(value)}.`;
  if (kind.lacks?.(element, value as never))
    return `This control does not offer ${JSON.stringify(value)}.`;
  return undefined;
};

const isTooLong = (element: Control, value: unknown) => {
  const { maxLength = -1 } = element as HTMLInputElement;
  return maxLength >= 0 && typeof value === "string" && value.length > maxLength;
};

const nativePrimitive = (name: string, kindName: KindName, secret: boolean) => {
  const kind: Kind = kinds[kindName];
  const { key } = kind;
  return definePrimitive({
    name,
    options: { element: () => undefined },
    state: ({ element }: { element: Control }) =>
      ({
        ...(key && { [key]: kind.read(element) }),
        ...kind.extra?.(element),
      }) as Record<string, unknown>,
    controlled: key ? [key] : [],
    api: (context) => {
      const { element } = context.options();
      const change = createChange(context);
      let isFollowing = false;
      const refresh = (source: ChangeSource) => {
        if (kind.extra) context.store.set(kind.extra(element));
        if (!key || (isFollowing && source === "programmatic")) return;
        change(key, kind.read(element), { reason: "input-change", source });
      };
      const write = (value: never) => {
        const problem = problemWith(element, kind, value);
        if (problem !== undefined) throw new Error(problem);
        if (isTooLong(element, value))
          throw new Error(
            `This field takes at most ${(element as HTMLInputElement).maxLength} characters.`,
          );
        const before = context.store.get()[key!];
        if (!setControl(element, kind, value)) throw new Error(refusal);
        let tries = 60;
        isFollowing = true;
        const follow = () => {
          refresh("agent");
          tries -= 1;
          isFollowing = tries > 0 && Object.is(context.store.get()[key!], before);
          if (isFollowing) setTimeout(follow, 16);
        };
        setTimeout(follow);
      };
      return { refresh, setValue: write, setChecked: write };
    },
    slots: (slot) => ({ root: slot({}) }),
    agent: {
      actions: key ? [key === "checked" ? "setChecked" : "setValue"] : [],
      ...(secret && { secret }),
      closed: kindName === "radio" || kindName === "select",
    },
  });
};

type Native = ReturnType<typeof nativePrimitive>;

const primitives = new Map<string, Native>();

const primitiveFor = (name: string, kind: KindName, secret: boolean) => {
  const id = `${name} ${kind} ${secret}`;
  const primitive = primitives.get(id) ?? nativePrimitive(name, kind, secret);
  primitives.set(id, primitive);
  return primitive;
};

export const controls = 'button, input, select, textarea, [role="radiogroup"]';

const secrets = new WeakSet<Element>();

let count = 0;

export const attach = (element: Element): Attached | undefined => {
  const kindName = kindOf(element);
  if (!kindName) return undefined;
  if (element.matches('[type="password"]')) secrets.add(element);
  const isSecret = secrets.has(element);
  const kind: Kind = kinds[kindName];
  const control = element as Control;
  count += 1;
  const id = `native-${count}`;
  const make = primitiveFor(componentName(element, kindName), kindName, isSecret);
  const instance = make({ id, element: control });
  const { refresh } = instance.api as Pick<Attached, "refresh">;
  const detach = bind(instance.part("root"), control, { by: "framework", attaches: "all" });
  return {
    id,
    refresh,
    detach,
    isCurrent: () =>
      kindOf(element) === kindName && (isSecret || !element.matches('[type="password"]')),
    read: () => kind.read(control),
    restore: async (value) => {
      if (kindName === "radio" && value === null)
        return "A radio group keeps a choice once one is made.";
      const problem = problemWith(control, kind, value);
      if (problem !== undefined) return problem;
      if (!setControl(control, kind, value as never)) return refusal;
      for (let tries = 60; tries > 0; tries -= 1) {
        await new Promise((resolve) => setTimeout(resolve, 16));
        if (Object.is(kind.read(control), value)) return undefined;
      }
      return "The control did not take the earlier value.";
    },
  };
};

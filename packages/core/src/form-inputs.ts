import type { FieldState, Refusal } from "./engines/form/index.ts";

export interface EnteredBefore {
  data: FormData;
  unreadable: string[];
  focused: string | undefined;
}

export const focusedName = (form: HTMLFormElement) =>
  form.querySelector<HTMLInputElement>(":is(input, select, textarea):focus")?.name;

export const enteredBefore = (form: HTMLFormElement): EnteredBefore => {
  const inputs = [...form.elements].filter((element) => element instanceof HTMLInputElement);
  const data = new FormData(form);
  for (const { type, name, value, defaultValue } of inputs)
    if (type === "datetime-local" && value === defaultValue) data.delete(name);
  return {
    data,
    focused: focusedName(form),
    unreadable: inputs.filter(({ validity }) => validity.badInput).map(({ name }) => name),
  };
};

type ValidatedControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

const refusals = new WeakMap<Element, string>();

export const setRefusal = (control: ValidatedControl, validity: string, refusal = validity) => {
  control.setCustomValidity(validity);
  refusals.set(control, refusal);
};

export const refusalIn = (part: Element): Refusal | undefined => {
  const controls = [...part.querySelectorAll<ValidatedControl>("input, textarea, select")].filter(
    ({ willValidate }) => willValidate,
  );
  const text = controls.map((control) => refusals.get(control)).find(Boolean);
  if (text !== undefined) return { text };
  return controls.some(({ validity }) => validity.customError || validity.badInput)
    ? {}
    : undefined;
};

export const refusalsIn = (
  form: HTMLFormElement,
  fields: readonly FieldState[],
  idOf: (inputName: string) => string,
): ReadonlyMap<string, Refusal | undefined> =>
  new Map(
    fields.flatMap(({ key, field, inputName, rows }) => {
      if (rows)
        return [
          ...refusalsIn(
            form,
            rows.flatMap((row) => row.fields),
            idOf,
          ),
        ];
      const part = form.querySelector(`#${CSS.escape(idOf(inputName))}`);
      return part && field.type !== "list" ? [[key, refusalIn(part)] as const] : [];
    }),
  );

export const hasFocusIn = (part: Element) => {
  const { activeElement } = part.getRootNode() as Document | ShadowRoot;
  if (!activeElement || !part.contains(activeElement)) return false;
  const layer = activeElement.closest(":popover-open, :modal");
  return !layer || !part.contains(layer);
};

export const isPickingIn = (part: Element) => part.querySelector('[aria-expanded="true"]') !== null;

export const sendsOnEnter = (target: EventTarget | null, form: HTMLFormElement) =>
  target instanceof HTMLInputElement &&
  target.form === form &&
  ![...form.elements].some((element) => (element as HTMLButtonElement).type === "submit");

export const submitForm = (form: HTMLFormElement | null) => {
  const button = [...(form?.elements ?? [])].find(
    (element): element is HTMLButtonElement | HTMLInputElement =>
      element.matches("button, input") && (element as HTMLButtonElement).type === "submit",
  );
  if (button) button.click();
  else form?.requestSubmit();
};

const anyDate: Partial<Record<string, string>> = {
  date: "2000-01-01",
  "datetime-local": "2000-01-01T00:00",
};

export const showText = (control: HTMLInputElement | HTMLTextAreaElement, text: string) => {
  const isUnreadable = control.validity.badInput;
  const full = anyDate[control.type];
  if (isUnreadable && full !== undefined) control.value = full;
  if (isUnreadable || control.value !== text) control.value = text;
};

type Press = Pick<PointerEvent, "currentTarget" | "pointerId" | "button" | "clientX" | "clientY">;

const scrollsAround = (element: Element) => {
  const scrolls: number[] = [];
  let node: Node | null = element;
  while (node) {
    if (node instanceof Element) scrolls.push(node.scrollLeft, node.scrollTop);
    node = node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);
  }
  return scrolls.join(" ");
};

const isVisible = (element: Element) =>
  element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

export const keepPress = (event: Press) => {
  const { currentTarget, pointerId } = event;
  if (event.button !== 0 || !(currentTarget instanceof HTMLButtonElement)) return;
  const place = () => {
    const { x, y } = currentTarget.getBoundingClientRect();
    return `${x} ${y}`;
  };
  const pressed = place();
  const scrolls = scrollsAround(currentTarget);
  const ended = new AbortController();
  const end = (up: PointerEvent) => {
    if (up.pointerId !== pointerId) return;
    ended.abort();
    const isStill = Math.hypot(up.clientX - event.clientX, up.clientY - event.clientY) < 10;
    const isOnButton = up.composedPath().includes(currentTarget);
    if (up.type !== "pointerup" || !isStill || isOnButton || !isVisible(currentTarget)) return;
    if (place() !== pressed && scrollsAround(currentTarget) === scrolls) currentTarget.click();
  };
  for (const type of ["pointerup", "pointercancel"] as const)
    document.addEventListener(type, end, { capture: true, signal: ended.signal });
};

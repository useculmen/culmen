import { sourceOf } from "@ui-sdk/core";
import { attach, controls, isWriting, type Attached } from "./native.ts";

const confirmMark = "data-agent-confirm";
const hiddenMark = "data-agent-hidden";

const forPeople =
  ".culmen-access-list, .culmen-approval-request, .culmen-change-history__restore, .culmen-change-review, .culmen-question, .culmen-data-grid__choices, .culmen-data-import, .culmen-diff-view__actions, .culmen-document-editor__review, .culmen-job-tray__cancel, .culmen-job-tray__retry, .culmen-job-tray__dismiss, .culmen-job-tray__clear, .culmen-notification-center__action, .culmen-notification-center__read, .culmen-notification-center__read-all, .culmen-notification-settings, .culmen-sign-in, .culmen-undo-deadline";

const candidates = `${controls}, [data-danger], ${forPeople}`;

const formActions = new Set(["submit", "image", "reset"]);

const isConsequential = (element: Element) =>
  element.matches("[data-danger]") ||
  ((element instanceof HTMLButtonElement || element instanceof HTMLInputElement) &&
    element.form !== null &&
    formActions.has(element.type));

export const nameOf = (element: Element) => {
  const labels = (element.getAttribute("aria-labelledby") ?? "")
    .split(/\s+/)
    .map((id) => (id ? document.getElementById(id)?.textContent?.trim() : ""));
  const picture = element.querySelector("[aria-label], [alt]");
  const names = [
    labels.filter(Boolean).join(" "),
    element.getAttribute("aria-label"),
    element instanceof HTMLInputElement && (element.alt || element.value || element.type),
    element.textContent?.trim(),
    picture?.getAttribute("aria-label") ?? picture?.getAttribute("alt"),
    element.getAttribute("title"),
  ];
  return names.find(Boolean) || "";
};

const formState = (element: Element) => {
  const form = (element as HTMLButtonElement).form ?? element.closest("form");
  return JSON.stringify(
    [...(form?.elements ?? [])].map((control) => {
      const { value, checked } = control as HTMLInputElement;
      return [value, checked];
    }),
  );
};

const createWatch = () => {
  const attached = new Map<Element, Attached>();
  const marked = new Map<Element, string>();
  let isStopped = false;

  const unmark = (element: Element) => {
    const mark = marked.get(element);
    if (mark !== undefined) element.removeAttribute(mark);
    marked.delete(element);
  };

  const setMark = (element: Element, name: string, text: string) => {
    if (!marked.has(element) && element.hasAttribute(name)) return;
    marked.set(element, name);
    if (element.getAttribute(name) !== text) element.setAttribute(name, text);
  };

  const mark = (element: Element) => {
    if (element.matches(forPeople)) setMark(element, hiddenMark, "");
    else if (isConsequential(element)) {
      setMark(element, confirmMark, `Presses "${nameOf(element)}"`);
    } else unmark(element);
  };

  const detach = (element: Element) => {
    attached.get(element)?.detach();
    attached.delete(element);
  };

  const visit = (element: Element) => {
    mark(element);
    if (!element.matches(controls)) return;
    if (attached.get(element)?.isCurrent()) return;
    detach(element);
    const control = attach(element);
    if (control) attached.set(element, control);
  };

  const visitAll = () => {
    if (isStopped) return;
    for (const element of attached.keys()) if (!element.isConnected) detach(element);
    for (const element of marked.keys()) if (!element.isConnected) unmark(element);
    for (const element of document.body.querySelectorAll(candidates)) visit(element);
  };

  const observer = new MutationObserver(visitAll);

  const hear = (event: Event) => {
    if (isWriting() || !(event.target instanceof Element)) return;
    const control =
      attached.get(event.target) ?? attached.get(event.target.closest('[role="radiogroup"]')!);
    const source = sourceOf(event);
    if (!control || source === "programmatic") return;
    control.refresh(source);
    setTimeout(() => control.refresh(source));
  };

  visitAll();
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [
      "data-danger",
      "type",
      "form",
      "aria-label",
      "aria-labelledby",
      "title",
      "alt",
      "value",
    ],
  });
  window.addEventListener("input", hear);
  window.addEventListener("change", hear);

  return {
    find: (id: string) => [...attached.values()].find((control) => control.id === id),
    refresh: () => {
      visitAll();
      for (const control of attached.values()) control.refresh("programmatic");
    },
    confirmed: (text: string) => {
      visitAll();
      const shown = [...document.querySelectorAll(`[${confirmMark}]`)]
        .map((element) => ({
          element,
          wording: element.getAttribute(confirmMark)!,
          form: formState(element),
        }))
        .filter(({ wording }) => text.includes(wording));
      return () => {
        visitAll();
        return {
          isSame: shown.every(
            ({ element, wording }) =>
              element.isConnected && element.getAttribute(confirmMark) === wording,
          ),
          isSameForm: shown.every(({ element, form }) => formState(element) === form),
        };
      };
    },
    stop: () => {
      isStopped = true;
      observer.disconnect();
      window.removeEventListener("input", hear);
      window.removeEventListener("change", hear);
      for (const element of attached.keys()) detach(element);
      for (const element of marked.keys()) unmark(element);
    },
  };
};

let shared: ReturnType<typeof createWatch> | undefined;
let users = 0;

export const watchControls = () => {
  shared ??= createWatch();
  users += 1;
  const { stop, ...watch } = shared;
  return {
    ...watch,
    stop: () => {
      users -= 1;
      if (users > 0) return;
      stop();
      shared = undefined;
    },
  };
};

import { onTestFinished } from "vitest";
import { page } from "vitest/browser";
import { createPerson, type Person, type PersonOptions } from "./person.ts";

export interface AppOptions extends PersonOptions {
  at?: string;
}

export const openApp = async (
  mount: (root: HTMLElement) => () => void,
  { at = "", ...options }: AppOptions = {},
): Promise<Person & { leave: () => void }> => {
  const address = location.href;
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.classList.add("culmen");
  history.replaceState(null, "", at || location.pathname);
  await page.viewport(1280, 800);
  const root = document.body.appendChild(document.createElement("div"));
  const unmount = mount(root);
  let isOpen = true;
  const leave = () => {
    if (!isOpen) return;
    isOpen = false;
    unmount();
    root.remove();
  };
  onTestFinished(() => {
    leave();
    history.replaceState(null, "", address);
  });
  return { ...createPerson(options), leave };
};

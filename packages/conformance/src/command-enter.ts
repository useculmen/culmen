import { server, userEvent } from "vitest/browser";

const [command, other] =
  server.platform === "darwin" ? (["Meta", "Control"] as const) : (["Control", "Meta"] as const);

const withEnter = (key: string) => `{${key}>}{Enter}{/${key}}`;

export const commandEnter = withEnter(command);

export const otherEnter = withEnter(other);

export const enterPress = (init: KeyboardEventInit) =>
  new KeyboardEvent("keydown", {
    key: "Enter",
    [command === "Meta" ? "metaKey" : "ctrlKey"]: true,
    bubbles: true,
    cancelable: true,
    ...init,
  });

export const submitsAround = async (part: Element, area: HTMLElement) => {
  const form = document.createElement("form");
  let submits = 0;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submits += 1;
  });
  part.parentElement!.before(form);
  form.append(part.parentElement!);
  area.focus();
  await userEvent.keyboard(commandEnter);
  return submits;
};

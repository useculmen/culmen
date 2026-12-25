import { afterEach, expect, test } from "vitest";

const texts = {
  label: "Email",
  description: "We only use it to reply.",
  error: "Enter an email address.",
};
const ids = { id: "app-email", "aria-describedby": "app-note" };

export const appIdProps = { ...texts, ...ids, "data-testid": "part" };

export type Render = (container: HTMLElement) => () => void;

export function describeAppIds(components: Readonly<Record<string, Render>>) {
  const disposers: (() => void)[] = [];

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
  });

  test.each(Object.entries(components))(
    "%s keeps the ids and data attributes the app gives",
    (_, render) => {
      const note = document.createElement("p");
      note.id = ids["aria-describedby"];
      note.textContent = "Beside the form";
      const host = document.createElement("main");
      document.body.append(note, host);
      disposers.push(render(host));
      const control = host.querySelector(`#${ids.id}`)!;
      expect(host.querySelector('[data-testid="part"]')).not.toBeNull();
      const textOf = (name: string) =>
        control
          .closest(`[${name}]`)!
          .getAttribute(name)!
          .split(" ")
          .map((id) => document.getElementById(id)!.textContent);
      expect(textOf("aria-labelledby")[0]).toBe(texts.label);
      expect(textOf("aria-describedby")).toEqual([
        texts.description,
        texts.error,
        note.textContent,
      ]);
      const label = host.querySelector("label[for]");
      if (label) expect(label.getAttribute("for")).toBe(ids.id);
    },
  );
}

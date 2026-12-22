import spec from "@culmen/core/specs/avatar-group";
import { describe, expect, test } from "vitest";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export interface AvatarGroupContract extends StaticContract<typeof spec> {
  max?: number;
  total?: number;
}

export type Render = (props: AvatarGroupContract, container: HTMLElement) => () => void;

export const avatarGroupFixture = {
  "aria-label": "Members",
  people: ["Ada Reyes", "Ben Ito", "Cal Okoye", "Dee Park", "Eli Moss"].map((name) => ({ name })),
};

const names = (root: HTMLElement) =>
  [...root.querySelectorAll("[role=img]")].map((avatar) => avatar.getAttribute("aria-label"));

const renderScripted: Render = (props, container) => {
  const dispose = renderMarkup(spec)(props, container);
  for (const [part, slot] of [
    ["avatar", "avatar"],
    ["avatar__fallback", "avatar-fallback"],
  ])
    for (const element of container.querySelectorAll<HTMLElement>(`.culmen-${part}`))
      Object.assign(element.dataset, { slot, loadingStatus: "idle" });
  return dispose;
};

export function describeAvatarGroup(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, AvatarGroupContract>(
    spec,
    render,
    {},
    scripted ? renderScripted : renderMarkup(spec),
  );

  describe("AvatarGroup", () => {
    test("is a named list of people that ends with how many more there are", () => {
      const root = mount();
      expect([root.getAttribute("role"), root.getAttribute("aria-label")]).toEqual([
        "list",
        "Members",
      ]);
      expect(names(root)).toEqual(["Ada Reyes", "Ben Ito", "3 more"]);
    });

    test("overlaps the avatars", () => {
      const [first, second] = mount().children;
      expect(second!.getBoundingClientRect().left).toBeLessThan(
        first!.getBoundingClientRect().right,
      );
    });
  });

  describe.runIf(scripted)("AvatarGroup counts", () => {
    test("shows everyone when they fit, without a count", () => {
      expect(names(mount({ max: 5 }))).toEqual(avatarGroupFixture.people.map(({ name }) => name));
    });

    test("counts people that the list leaves out", () => {
      expect(names(mount({ max: 5, total: 1200 })).at(-1)).toBe("1,195 more");
    });
  });
}

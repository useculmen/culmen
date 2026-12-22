import { structure } from "@culmen/conformance/markup";
import { closeIcon, searchIcon } from "@culmen/icons";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, test } from "vitest";
import { Icon, IconProvider, type IconProps } from "./index.ts";

const structureOf = (icon: IconProps["icon"]) => {
  const container = document.createElement("div");
  const dispose = render(
    () => (
      <IconProvider sprite="">
        <Icon icon={icon} decorative />
      </IconProvider>
    ),
    container,
  );
  flush();
  const result = structure(container.firstElementChild!);
  dispose();
  return result;
};

test("an imported icon matches the markup of the same icon given by name", () => {
  expect(structureOf(closeIcon)).toEqual(structureOf("close"));
  expect(structureOf(searchIcon)).not.toEqual(structureOf("close"));
});

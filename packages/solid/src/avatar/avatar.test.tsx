import "@culmen/css/avatar.css";
import { avatarFixture, describeAvatar } from "@culmen/conformance/avatar";
import { render } from "@solidjs/web";
import { flush, omit, Show } from "solid-js";
import { describe, expect, test } from "vitest";
import { Avatar } from "./avatar.tsx";

describe("parts", () => {
  describeAvatar((props, container) => {
    const rest = omit(props, "src");
    const dispose = render(
      () => (
        <Avatar.Root {...rest} role="img" aria-label={avatarFixture.alt}>
          <Show when={props.src}>{(src) => <Avatar.Image src={src()} alt="" />}</Show>
          <Avatar.Fallback>{avatarFixture.fallback}</Avatar.Fallback>
        </Avatar.Root>
      ),
      container,
    );
    flush();
    return dispose;
  });
});

describe("whole", () => {
  describeAvatar((props, container) => {
    const rest = omit(props, "src");
    const dispose = render(
      () => (
        <Avatar
          {...rest}
          name={avatarFixture.alt}
          {...(props.src === undefined ? {} : { src: props.src })}
        />
      ),
      container,
    );
    flush();
    return dispose;
  });
});

test("makes initials and an accessible name from a name", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <Avatar name="ada m. king" />, container);
  flush();
  const avatar = container.querySelector("[role=img]")!;
  expect([avatar.getAttribute("aria-label"), avatar.textContent]).toEqual(["ada m. king", "AK"]);
  dispose();
  container.remove();
});

test("says the presence in words and gives each its own shape", () => {
  document.body.classList.add("culmen");
  const container = document.body.appendChild(document.createElement("div"));
  const presences = ["online", "away", "busy", "offline"] as const;
  const dispose = render(
    () => presences.map((presence) => <Avatar name="Ada" presence={presence} />),
    container,
  );
  flush();
  expect(
    [...container.querySelectorAll("[role=img]")].map((avatar) =>
      avatar.getAttribute("aria-label"),
    ),
  ).toEqual(["Ada, online", "Ada, away", "Ada, do not disturb", "Ada, offline"]);
  const shapes = [...container.querySelectorAll(".culmen-avatar__presence")].map((dot) => {
    const { backgroundImage, backgroundColor } = getComputedStyle(dot);
    return `${backgroundImage} ${backgroundColor}`.replaceAll(/oklch\([^)]*\)/g, "color");
  });
  expect(shapes).toHaveLength(4);
  expect(new Set(shapes.slice(1, 3)).size).toBe(2);
  dispose();
  container.remove();
});

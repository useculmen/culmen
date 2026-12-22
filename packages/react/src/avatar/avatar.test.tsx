import "@culmen/css/avatar.css";
import { avatarFixture, describeAvatar } from "@culmen/conformance/avatar";
import { describe, expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Avatar } from "./index.ts";

describe("parts", () => {
  describeAvatar(({ class: className, ...props }, container) => {
    const { src, ...rest } = props;
    return mount(
      <Avatar.Root {...rest} className={className} role="img" aria-label={avatarFixture.alt}>
        {src && <Avatar.Image src={src} alt="" />}
        <Avatar.Fallback>{avatarFixture.fallback}</Avatar.Fallback>
      </Avatar.Root>,
      container,
    );
  });
});

describe("whole", () => {
  describeAvatar(({ class: className, ...props }, container) => {
    const { src, ...rest } = props;
    return mount(
      <Avatar
        {...rest}
        className={className}
        name={avatarFixture.alt}
        {...(src === undefined ? {} : { src: src })}
      />,
      container,
    );
  });
});

test("makes initials and an accessible name from a name", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(<Avatar name="ada m. king" />, container);
  const avatar = container.querySelector("[role=img]")!;
  expect([avatar.getAttribute("aria-label"), avatar.textContent]).toEqual(["ada m. king", "AK"]);
  dispose();
  container.remove();
});

test("says the presence in words", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const presences = ["online", "away", "busy", "offline"] as const;
  const dispose = mount(
    <>
      {presences.map((presence) => (
        <Avatar key={presence} name="Ada" presence={presence} />
      ))}
    </>,
    container,
  );
  expect(
    [...container.querySelectorAll("[role=img]")].map((avatar) => [
      avatar.getAttribute("aria-label"),
      avatar.querySelectorAll(".culmen-avatar__presence").length,
    ]),
  ).toEqual([
    ["Ada, online", 1],
    ["Ada, away", 1],
    ["Ada, do not disturb", 1],
    ["Ada, offline", 1],
  ]);
  dispose();
  container.remove();
});

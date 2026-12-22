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

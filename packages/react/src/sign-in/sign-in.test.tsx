import "@culmen/css/sign-in.css";
import { describeSignIn } from "@culmen/conformance/sign-in";
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { SignIn } from "./sign-in.tsx";

describeSignIn(({ class: className, ...props }, container) =>
  mount(<SignIn {...props} className={className} />, container),
);

test.each([
  ["cannot be sent", undefined, true],
  ["goes to the app's address", "/sign-in", false],
])("before the script has loaded, a password %s", (_, action, off) => {
  const host = document.createElement("div");
  host.innerHTML = renderToString(
    <SignIn onPassword={() => ({ status: "failed" })} action={action} />,
  );
  expect(host.querySelector<HTMLButtonElement>("[type=submit]")!.disabled).toBe(off);
});

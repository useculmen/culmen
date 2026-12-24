import "@culmen/css/icon-button.css";
import "@culmen/css/code-block.css";
import { describeCodeBlock } from "@culmen/conformance/code-block";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { CodeBlock } from "./code-block.tsx";

describeCodeBlock(({ children, class: className, ...props }, container) =>
  mount(<CodeBlock code={children} {...props} className={className} />, container),
);

test("a press that a controlling app ignores is forgotten when it gives up control", async () => {
  const view = mountWith<boolean | undefined>(
    false,
    (expanded) => <CodeBlock code={"a\nb\nc\nd\ne\nf"} foldAfter={2} expanded={expanded} />,
    document.body,
  );
  await userEvent.click(document.querySelector(".culmen-code-block__fold")!);
  view.set(undefined);
  expect(document.querySelectorAll(".culmen-code-block__line")).toHaveLength(2);
  view.dispose();
});

import "@culmen/css/comment-layer.css";
import { describeCommentLayer, layerThreads } from "@culmen/conformance/comment-layer";
import { commentTarget, type ChangeDetails, type NewCommentThread } from "@culmen/core";
import { useState } from "react";
import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { Comments } from "../comments/comments.tsx";
import { mount } from "../story-support/mount.tsx";
import { CommentLayer } from "./comment-layer.tsx";

const figures = () => (
  <>
    <p {...commentTarget("late", "Late figure")}>Late: $5,400</p>
    <p {...commentTarget("paid", "Paid figure")}>Paid: $8,120</p>
  </>
);

describeCommentLayer(({ class: className, ...props }, container) =>
  mount(
    <CommentLayer
      threads={layerThreads}
      defaultCurrent="stand-out"
      picking
      {...props}
      className={className}
    >
      {figures()}
    </CommentLayer>,
    container,
  ),
);

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
});

const one = <E extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector);

const mountScreen = () => {
  const reasons: string[] = [];
  const keep = (details: ChangeDetails) => reasons.push(details.reason);
  function Screen() {
    const [picking, setPicking] = useState(false);
    const [fresh, setFresh] = useState<NewCommentThread | null>(null);
    return (
      <>
        <button id="start" type="button" onClick={() => setPicking(true)}>
          Comment
        </button>
        <CommentLayer
          threads={[]}
          newThread={fresh}
          picking={picking}
          onPickingChange={(next, details) => {
            keep(details);
            setPicking(next);
          }}
          onPick={({ id, label }) => setFresh({ id: "fresh", target: id, about: label })}
        >
          {figures()}
        </CommentLayer>
        <Comments threads={[]} newThread={fresh} onAdd={() => {}} />
      </>
    );
  }
  const host = document.body.appendChild(document.createElement("div"));
  dispose = mount(<Screen />, host);
  return reasons;
};

test("moves focus to the targets, and Escape brings it back", async () => {
  const reasons = mountScreen();
  one("#start")!.focus();
  await userEvent.keyboard("{Enter}");
  await expect
    .poll(() => document.activeElement?.getAttribute("aria-label"))
    .toBe("Comment on Late figure");
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => document.activeElement?.id).toBe("start");
  expect(reasons).toEqual(["escape-key"]);
  expect(one(".culmen-comment-layer__picks")).toBeNull();
});

test("a picked target gets the focus into a new comment", async () => {
  const reasons = mountScreen();
  one("#start")!.focus();
  await userEvent.keyboard("{Enter}{ArrowDown}{Enter}");
  await expect.poll(() => document.activeElement?.getAttribute("role")).toBe("textbox");
  expect(reasons).toEqual(["item-press"]);
  expect(one(".culmen-comments__about")!.textContent).toBe("Paid figure");
});

import { useRef } from "react";
import { expect, test } from "vitest";
import { useFocusReturn } from "./focus-return.ts";
import { mountWith } from "./story-support/mount.tsx";

function Card({ isDone }: { isDone: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const focus = useFocusReturn(root, String(isDone), status);
  return (
    <div ref={root} onFocus={focus.enter} onBlur={focus.leave}>
      <p ref={status} tabIndex={-1}>
        Status
      </p>
      <div inert={isDone}>
        <button type="button">Allow</button>
      </div>
    </div>
  );
}

test("takes the focus out of a part that can no longer be used", async () => {
  const { dispose, set } = mountWith(false, (isDone) => <Card isDone={isDone} />, document.body);
  document.querySelector("button")!.focus();
  set(true);
  await Promise.resolve();
  expect(document.activeElement?.textContent).toBe("Status");
  dispose();
});

import "@culmen/css/icon-button.css";
import "@culmen/css/message-actions.css";
import { describeMessageActions } from "@culmen/conformance/message-actions";
import { render } from "@solidjs/web";
import { pinIcon } from "@culmen/icons";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { MessageActions } from "./message-actions.tsx";

describeMessageActions((props, container) => {
  const dispose = render(
    () => <MessageActions copyText="" onRetry={() => {}} onRatingChange={() => {}} {...props} />,
    container,
  );
  flush();
  return dispose;
});

test("keeps focus on an action whose label changes when it is pressed", async () => {
  const [pinned, setPinned] = createSignal(false);
  const dispose = render(
    () => (
      <MessageActions
        aria-label="Message actions"
        actions={[
          {
            icon: pinIcon,
            label: pinned() ? "Unpin" : "Pin",
            onSelect: () => setPinned((was) => !was),
          },
        ]}
      />
    ),
    document.body,
  );
  flush();
  document.querySelector<HTMLElement>(".culmen-message-actions__action")!.focus();
  await userEvent.keyboard("{Enter}");
  expect(document.activeElement!.getAttribute("aria-label")).toBe("Unpin");
  dispose();
});

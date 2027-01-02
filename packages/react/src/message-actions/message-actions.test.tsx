import "@culmen/css/icon-button.css";
import "@culmen/css/message-actions.css";
import { describeMessageActions } from "@culmen/conformance/message-actions";
import { pinIcon } from "@culmen/icons";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { MessageActions } from "./message-actions.tsx";

describeMessageActions(({ class: className, ...props }, container) =>
  mount(
    <MessageActions
      copyText=""
      onRetry={() => {}}
      onRatingChange={() => {}}
      {...props}
      className={className}
    />,
    container,
  ),
);

test("keeps focus on an action whose label changes when it is pressed", async () => {
  const { set, dispose } = mountWith(
    false,
    (pinned) => (
      <MessageActions
        aria-label="Message actions"
        actions={[{ icon: pinIcon, label: pinned ? "Unpin" : "Pin", onSelect: () => set(!pinned) }]}
      />
    ),
    document.body,
  );
  document.querySelector<HTMLElement>(".culmen-message-actions__action")!.focus();
  await userEvent.keyboard("{Enter}");
  expect(document.activeElement!.getAttribute("aria-label")).toBe("Unpin");
  dispose();
});

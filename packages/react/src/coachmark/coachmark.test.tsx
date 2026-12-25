import "@culmen/css/coachmark.css";
import "@culmen/css/tour.css";
import { describeCoachmark, type CoachmarkContract } from "@culmen/conformance/coachmark";
import { StrictMode, useState } from "react";
import { describe, expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Button } from "../button/button.tsx";
import { mount } from "../story-support/mount.tsx";
import { Tour } from "../tour/index.ts";
import { Coachmark } from "./index.ts";

const view = ({
  class: className,
  children,
  button,
  action,
  onAction,
  ...props
}: CoachmarkContract) => (
  <Coachmark
    {...props}
    className={className}
    actions={
      action && (
        <Button size="sm" onClick={() => onAction?.()}>
          {action}
        </Button>
      )
    }
  >
    {button ? <Button>{button}</Button> : children}
  </Coachmark>
);

describeCoachmark((props, container) => mount(view(props), container));

describe("in StrictMode", () => {
  describeCoachmark((props, container) => mount(<StrictMode>{view(props)}</StrictMode>, container));
});

const Started = () => {
  const [open, setOpen] = useState(false);
  return (
    <main>
      <Coachmark
        title="Export"
        description="Send a report."
        actions={<Button onClick={() => setOpen(true)}>Show me</Button>}
      >
        <Button>Export</Button>
      </Coachmark>
      <Tour
        open={open}
        onOpenChange={setOpen}
        steps={[{ title: "Pick a format", description: "A PDF or a spreadsheet." }]}
      />
    </main>
  );
};

test("an action that starts a tour leaves the focus on the part when the tour ends", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  onTestFinished(mount(<Started />, host));
  await userEvent.click(page.getByRole("button", { name: "New: Export" }));
  await userEvent.click(page.getByRole("button", { name: "Show me" }));
  await expect.element(page.getByRole("dialog", { name: "Pick a format" })).toBeVisible();
  await expect.poll(() => document.activeElement?.textContent).toBe("Done");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.activeElement?.textContent).toBe("Export");
});

const Saved = () => {
  const [seen, setSeen] = useState(false);
  return (
    <Coachmark
      title="Export"
      description="Send a report."
      seen={seen}
      onSeenChange={() => void setTimeout(() => setSeen(true), 50)}
    >
      <Button>Export</Button>
    </Coachmark>
  );
};

test("gives the part the focus when the app sets seen after it has saved", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  onTestFinished(mount(<Saved />, host));
  await userEvent.click(page.getByRole("button", { name: "New: Export" }));
  await expect.poll(() => document.activeElement?.textContent).toBe("Got it");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.querySelector("[data-seen]")).not.toBeNull();
  await expect.poll(() => document.activeElement?.textContent).toBe("Export");
});

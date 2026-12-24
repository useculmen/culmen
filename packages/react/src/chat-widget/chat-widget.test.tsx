import "@culmen/css/chat-widget.css";
import "@culmen/css/drawer.css";
import "@culmen/css/prompt-input.css";
import "@culmen/css/toast.css";
import { chatWidgetFixture, describeChatWidget } from "@culmen/conformance/chat-widget";
import { animationsDone } from "@culmen/conformance/overlay";
import { downloadIcon } from "@culmen/icons";
import { useState } from "react";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Drawer } from "../drawer/index.ts";
import { PromptInput } from "../prompt-input/index.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import { createToaster, Toaster } from "../toast/index.ts";
import { ChatWidget, type ChatWidgetView } from "./index.ts";

const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();

describeChatWidget(({ actions, onAction, title = "", class: className, ...props }, container) =>
  mount(
    <ChatWidget
      {...props}
      className={className}
      title={title}
      actions={(actions ?? []).map((label) => ({
        id: label,
        label,
        icon: downloadIcon,
        onSelect: () => onAction?.(label),
      }))}
    />,
    container,
  ),
);

function AskFromPage() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Ask about this page</button>
      <ChatWidget
        title={chatWidgetFixture.title}
        open={open}
        onOpenChange={setOpen}
        footer={<PromptInput aria-label="Your question" />}
      />
    </>
  );
}

test("focuses the field from a control of the app, and gives focus back to it", async () => {
  await page.viewport(1280, 800);
  onTestFinished(mount(<AskFromPage />, document.body.appendChild(document.createElement("div"))));
  const control = page.getByRole("button", { name: "Ask about this page" });
  await userEvent.click(control);
  await expect.poll(() => document.activeElement?.localName).toBe("textarea");
  await userEvent.keyboard("Hello{Escape}");
  await expect.poll(() => document.activeElement).toBe(control.element());
  await userEvent.click(control);
  await expect.element(page.getByRole("textbox")).toHaveValue("Hello");
});

test("shows a greeting that changed while the panel was open", async () => {
  const { dispose, set } = mountWith(
    "Need help?",
    (greeting) => <ChatWidget title={chatWidgetFixture.title} defaultOpen greeting={greeting} />,
    document.body.appendChild(document.createElement("div")),
  );
  onTestFinished(dispose);
  set("Your order has left");
  await userEvent.click(page.getByRole("button", { name: "Minimize" }));
  await expect.element(page.getByRole("button", { name: "Your order has left" })).toBeVisible();
});

const showToast = (props: { defaultView?: ChatWidgetView; hasDrawer?: boolean }) => {
  const toaster = createToaster({ duration: Infinity });
  toaster("Saved");
  onTestFinished(
    mount(
      <>
        <ChatWidget
          title={chatWidgetFixture.title}
          defaultView={props.defaultView}
          footer={<PromptInput aria-label="Your question" />}
        />
        {props.hasDrawer && (
          <Drawer.Root defaultOpen>
            <Drawer.Content aria-label="Filters">
              <Drawer.Footer>
                <div style={{ blockSize: "7.5rem" }} />
              </Drawer.Footer>
            </Drawer.Content>
          </Drawer.Root>
        )}
        <Toaster toaster={toaster} />
      </>,
      document.body.appendChild(document.createElement("div")),
    ),
  );
};

test("keeps toasts off its button and off its open panel", async () => {
  await page.viewport(1280, 800);
  showToast({});
  await expect.element(page.getByText("Saved")).toBeVisible();
  await animationsDone();
  expect(box(".culmen-toast").bottom).toBeLessThan(box(".culmen-chat-widget__launcher").top);
  await userEvent.click(page.getByRole("button", { name: chatWidgetFixture.title }));
  await animationsDone();
  expect(box(".culmen-toast").right).toBeLessThan(box(".culmen-chat-widget__panel").left);
});

test.each([
  ["large", 1280, 800],
  ["corner", 900, 800],
  ["corner", 390, 664],
] as const)(
  "keeps toasts above the footer of a %s panel on a screen %i wide",
  async (defaultView, width, height) => {
    await page.viewport(width, height);
    showToast({ defaultView });
    await userEvent.click(page.getByRole("button", { name: chatWidgetFixture.title }));
    await expect.element(page.getByText("Saved")).toBeVisible();
    await animationsDone();
    expect(box(".culmen-toast").bottom).toBeLessThanOrEqual(box(".culmen-chat-widget__footer").top);
  },
);

test("leaves toasts above the footer of an open drawer", async () => {
  await page.viewport(1280, 800);
  showToast({ hasDrawer: true });
  await expect.element(page.getByText("Saved")).toBeVisible();
  await animationsDone();
  expect(box(".culmen-toast").bottom).toBeLessThanOrEqual(box(".culmen-drawer__footer").top);
});

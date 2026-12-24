import "@culmen/css/agent-presence.css";
import { agentPresenceFixture, describeAgentPresence } from "@culmen/conformance/agent-presence";
import { createOperator } from "@culmen/core/engines/bridge";
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import type { ReactNode } from "react";
import { mount, mountWith } from "../story-support/mount.tsx";
import { AlertDialog } from "../alert-dialog/index.ts";
import { Button } from "../button/button.tsx";
import { Popover } from "../popover/index.ts";
import { TextField } from "../text-field/text-field.tsx";
import { AgentPresence } from "./agent-presence.tsx";

describeAgentPresence(({ class: className, ...props }, container) =>
  mount(
    <AgentPresence {...props} className={className} agents={agentPresenceFixture()} />,
    container,
  ),
);

const frame = () => document.querySelector<HTMLElement>(".culmen-agent-presence__agent")!;

test("frames the control an agent uses, waits with it, follows it and then leaves", async () => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const operator = createOperator({ allow: ({ confirm }) => !confirm || promise });
  const { dispose, set } = mountWith(
    operator.presence.current(),
    (agents) => (
      <div style={{ paddingBlock: "100px 200vb" }}>
        <TextField label="Name" />
        <Button danger>Delete</Button>
        <AgentPresence agents={agents} />
      </div>
    ),
    document.body,
  );
  const stop = operator.presence.subscribe(() => set(operator.presence.current()));
  const act = operator.agent({ id: "planner", name: "Planner" }).act({
    steps: [
      { ref: "Name", action: "setValue", args: ["Atlas"] },
      { ref: "Delete", action: "press" },
    ],
  });
  const status = page.getByText("Planner is waiting for you");
  await expect.element(status).toBeInTheDocument();
  const button = document.querySelector("button")!;
  const offset = () => frame().getBoundingClientRect().y - button.getBoundingClientRect().y;
  expect(frame().dataset["status"]).toBe("waiting");
  expect(offset()).toBeCloseTo(0);
  window.scrollBy(0, 60);
  await new Promise(requestAnimationFrame);
  expect(offset()).toBeCloseTo(0);
  resolve(true);
  expect((await act).ok).toBe(true);
  expect(frame().dataset["status"]).toBe("running");
  await new Promise((done) => setTimeout(done, 600));
  expect(frame()).not.toBeNull();
  await expect.poll(frame, { timeout: 3000 }).toBeNull();
  stop();
  operator.destroy();
  dispose();
});

test("hides the frame of a control that left the page", () => {
  const [agent] = agentPresenceFixture();
  agent!.element.remove();
  const dispose = mount(<AgentPresence agents={[agent!]} />, document.body);
  const shown = document.querySelector(".culmen-agent-presence__agent")!;
  expect(getComputedStyle(shown).visibility).toBe("hidden");
  dispose();
});

test("frames the button in an open dialog, and a second call by the same agent leaves it", async () => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const operator = createOperator({ allow: ({ confirm }) => !confirm || promise });
  const dispose = mount(
    <AlertDialog.Root defaultOpen>
      <AlertDialog.Trigger>Remove</AlertDialog.Trigger>
      <AlertDialog.Content>
        <AlertDialog.Title>Delete Atlas?</AlertDialog.Title>
        <AlertDialog.Actions>
          <AlertDialog.Close danger>Delete</AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>,
    document.body,
  );
  const by = { id: "planner" };
  const act = operator
    .agent(by)
    .act({ steps: [{ ref: "Delete Atlas?", action: "press", args: ["Delete"] }] });
  const held = () =>
    operator.presence.current().map(({ element, status }) => [element.textContent, status]);
  await expect.poll(held).toEqual([["Delete", "waiting"]]);
  await operator.agent(by).query({});
  await new Promise((done) => setTimeout(done, 1300));
  expect(held()).toEqual([["Delete", "waiting"]]);
  resolve(false);
  await act;
  await expect.poll(held, { timeout: 3000 }).toEqual([]);
  operator.destroy();
  dispose();
});

test("does not say an agent waits when its step was refused at once", async () => {
  const operator = createOperator();
  const dispose = mount(<Button danger>Delete</Button>, document.body);
  const { ok } = await operator
    .agent({ id: "planner" })
    .act({ steps: [{ ref: "Delete", action: "press" }] });
  expect(ok).toBe(false);
  expect(operator.presence.current()).toEqual([]);
  operator.destroy();
  dispose();
});

type AgentStep = { ref: string; action: string; args?: unknown[] };

const waitingFor = async (ui: ReactNode, steps: readonly AgentStep[]) => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const operator = createOperator({ allow: ({ action }) => action === "setValue" || promise });
  const dispose = mount(ui, document.body);
  const by = { id: "planner" };
  const act = operator.agent(by).act({ steps: [...steps] });
  const held = () => operator.presence.current().map(({ element, status }) => [element.id, status]);
  return {
    held,
    actAgain: (step: AgentStep) => operator.agent(by).act({ steps: [step] }),
    [Symbol.asyncDispose]: async () => {
      resolve(false);
      await act;
      operator.destroy();
      dispose();
    },
  };
};

const rowActions = (open: boolean, children: ReactNode) => (
  <>
    <TextField label="Name" />
    <Button id="page" danger>
      Delete
    </Button>
    <Popover.Root defaultOpen={open}>
      <Popover.Trigger id="trigger">Row actions</Popover.Trigger>
      <Popover.Content>
        <Popover.Title>Row actions</Popover.Title>
        {children}
      </Popover.Content>
    </Popover.Root>
  </>
);

const pressDelete = { ref: "Row actions", action: "press", args: ["Delete"] };

test("frames the button inside the popover that the agent named, not its twin on the page", async () => {
  await using view = await waitingFor(
    rowActions(
      true,
      <>
        <div inert>
          <Button id="inert">Delete</Button>
        </div>
        <Button id="inside" danger>
          Delete
        </Button>
      </>,
    ),
    [pressDelete],
  );
  await expect.poll(view.held).toEqual([["inside", "waiting"]]);
  await view.actAgain({ ref: "Name", action: "setValue", args: ["Atlas"] });
  expect(view.held()).toEqual([["inside", "waiting"]]);
});

test("frames the trigger of a closed popover while the agent asks to open it", async () => {
  await using view = await waitingFor(
    rowActions(
      false,
      <Button id="inside" danger>
        Delete
      </Button>,
    ),
    [pressDelete],
  );
  await expect.poll(view.held).toEqual([["trigger", "waiting"]]);
});

test("frames the button in a dialog that has no trigger", async () => {
  await using view = await waitingFor(
    <AlertDialog.Root defaultOpen>
      <AlertDialog.Content>
        <AlertDialog.Title>Delete Atlas?</AlertDialog.Title>
        <AlertDialog.Actions>
          <AlertDialog.Close id="inside" danger>
            Delete
          </AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>,
    [{ ref: "Delete Atlas?", action: "press", args: ["Delete"] }],
  );
  await expect.poll(view.held).toEqual([["inside", "waiting"]]);
});

test("stays where it is among open layers when the page draws the same agents again", () => {
  const [agent] = agentPresenceFixture();
  const { dispose, set } = mountWith(
    0,
    () => <AgentPresence agents={[{ ...agent! }]} />,
    document.body,
  );
  const show = vi.spyOn(HTMLElement.prototype, "showPopover");
  set(1);
  set(2);
  expect(show).not.toHaveBeenCalled();
  show.mockRestore();
  dispose();
});

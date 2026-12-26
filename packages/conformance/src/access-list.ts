import type { ChangeDetails } from "@culmen/core";
import type {
  AccessAnswer,
  AccessEntry,
  AccessRole,
  Invitation,
  InviteAnswer,
} from "@culmen/core/engines/access";
import type { Operator } from "@culmen/core/engines/bridge";
import spec from "@culmen/core/specs/access-list";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { clipboardEvent } from "./clipboard.ts";
import { describeStatic } from "./static.ts";

export const accessRoles: readonly AccessRole[] = [
  { value: "owner", label: "Owner" },
  { value: "editor", label: "Editor" },
  { value: "viewer", label: "Viewer" },
];

const you: AccessEntry = {
  id: "ada",
  kind: "person",
  name: "Ada Okafor",
  email: "ada@acme.io",
  role: "owner",
  isYou: true,
};

const lena: AccessEntry = {
  id: "lena",
  kind: "person",
  name: "Lena Fischer",
  email: "lena@acme.io",
  role: "editor",
};

const omar: AccessEntry = {
  id: "omar",
  kind: "invitation",
  name: "omar@acme.io",
  email: "omar@acme.io",
  role: "viewer",
};

export const accessFixture: readonly AccessEntry[] = [you, lena, omar];

export interface AccessListContract {
  class?: string;
  entries?: readonly AccessEntry[];
  domains?: readonly string[];
  maxInvites?: number;
  operator?: Operator;
  onInvite?: (invitation: Invitation, details: ChangeDetails) => InviteAnswer;
  onRoleChange?: (id: string, role: string, details: ChangeDetails) => AccessAnswer;
  onRemove?: (id: string, details: ChangeDetails) => AccessAnswer;
  onResend?: (id: string, details: ChangeDetails) => AccessAnswer;
}

export type Render = (props: AccessListContract, container: HTMLElement) => () => void;

const later = <T>() => {
  let answer!: (value: T) => void;
  const promise = new Promise<T>((resolve) => {
    answer = resolve;
  });
  return { promise, answer };
};

const all = (root: Element, name: string) => [
  ...root.querySelectorAll<HTMLElement>(`.culmen-access-list__${name}`),
];

const rowOf = (root: Element, name: string) =>
  all(root, "item").find((item) => item.textContent.includes(name))!;

const roleOf = (root: Element, name: string) => rowOf(root, name).querySelector("select")!;

const field = (root: Element) =>
  root.querySelector<HTMLInputElement>(".culmen-tags-input .culmen-combobox__input")!;

const chips = (root: Element) =>
  [...root.querySelectorAll(".culmen-combobox__chip-label")].map(({ textContent }) => textContent);

const write = async (root: Element, text: string) => {
  field(root).focus();
  const data = new DataTransfer();
  data.setData("text/plain", text);
  if (field(root).dispatchEvent(clipboardEvent("paste", data))) {
    await userEvent.fill(field(root), text);
    await userEvent.keyboard("{Enter}");
  }
};

const dialog = () => document.querySelector("[role='alertdialog'][data-open]");

const problems = (root: Element) => all(root, "problem").map(({ textContent }) => textContent);

export function describeAccessList(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, AccessListContract>(spec, render);

  describe("AccessList parts", () => {
    test("shows the role of the only owner as text", () => {
      const row = rowOf(mount(), "Ada Okafor");
      expect(row.querySelector("select, button")).toBeNull();
      expect(row.textContent).toContain("The only owner");
      expect(all(row, "fixed")[0]!.textContent).toBe("Owner");
    });

    test("stays inside a phone screen", () => {
      const root = mount();
      root.style.inlineSize = "18rem";
      expect(root.scrollWidth).toBe(root.clientWidth);
    });
  });

  describe.runIf(scripted)("AccessList behavior", () => {
    test("shows a new role while it is saved, and the old one with the reason when it is refused", async () => {
      const { promise, answer } = later<void | { error: string }>();
      const root = mount({ onRoleChange: () => promise });
      await userEvent.selectOptions(roleOf(root, "Lena"), "Viewer");
      await expect.poll(() => rowOf(root, "Lena").ariaBusy).toBe("true");
      expect(roleOf(root, "Lena").value).toBe("viewer");
      expect(rowOf(root, "omar").ariaBusy).toBeNull();
      answer({ error: "Only an owner can do this." });
      await expect.poll(() => problems(root)).toEqual(["Only an owner can do this."]);
      expect(roleOf(root, "Lena").value).toBe("editor");
      expect(rowOf(root, "Lena").ariaBusy).toBeNull();
      expect(roleOf(root, "Lena").getAttribute("aria-describedby")).toContain(
        all(root, "problem")[0]!.id,
      );
    });

    test("sends two changes of one row in order, and only the newest of those that wait", async () => {
      const calls: string[] = [];
      const answers = [later<void>(), later<void>()];
      const root = mount({
        onRoleChange: (_, role) => {
          calls.push(role);
          return answers[calls.length - 1]!.promise;
        },
        entries: [
          you,
          { ...lena, role: "viewer" },
          { ...you, id: "zed", name: "Zed", isYou: false },
        ],
      });
      await userEvent.selectOptions(roleOf(root, "Lena"), "Editor");
      await userEvent.selectOptions(roleOf(root, "Lena"), "Viewer");
      await userEvent.selectOptions(roleOf(root, "Lena"), "Owner");
      expect(calls).toEqual(["editor"]);
      expect(roleOf(root, "Lena").value).toBe("owner");
      answers[0]!.answer();
      await expect.poll(() => calls).toEqual(["editor", "owner"]);
      answers[1]!.answer();
      await expect.poll(() => rowOf(root, "Lena").ariaBusy).toBeNull();
    });

    test("says that a change was not saved when the app throws", async () => {
      const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
      const offline = new Error("offline");
      const root = mount({ onRoleChange: () => Promise.reject(offline) });
      await userEvent.selectOptions(roleOf(root, "Lena"), "Viewer");
      await expect.poll(() => problems(root)).toEqual(["This was not saved. Try again."]);
      expect(report).toHaveBeenCalledExactlyOnceWith(offline);
      report.mockRestore();
      expect(roleOf(root, "Lena").value).toBe("editor");
    });

    test("keeps the last owner while another steps down", async () => {
      const { promise, answer } = later<void | { error: string }>();
      const zed: AccessEntry = { ...lena, id: "zed", name: "Zed", role: "owner" };
      const root = mount({
        onRoleChange: () => promise,
        entries: [{ ...lena, role: "owner" }, zed],
      });
      await userEvent.selectOptions(roleOf(root, "Lena"), "Editor");
      await expect.poll(() => rowOf(root, "Zed").querySelector("select, button")).toBeNull();
      expect(rowOf(root, "Zed").textContent).toContain("The only owner");
      answer({ error: "Not now." });
      await expect.poll(() => roleOf(root, "Zed")).not.toBeNull();
    });

    test("asks before you lower your own role, and gives focus back", async () => {
      const onRoleChange = vi.fn();
      const root = mount({
        onRoleChange,
        entries: [you, { ...lena, role: "owner" }],
      });
      const select = roleOf(root, "Ada");
      select.focus();
      await userEvent.selectOptions(select, "Viewer");
      await expect.poll(() => dialog()?.textContent).toContain("Change your own role to Viewer?");
      expect(select.value).toBe("owner");
      await userEvent.keyboard("{Escape}");
      await expect.poll(dialog).toBeNull();
      expect(onRoleChange).not.toHaveBeenCalled();
      await expect.poll(() => document.activeElement).toBe(select);
      await userEvent.selectOptions(select, "Viewer");
      await expect.poll(dialog).not.toBeNull();
      await userEvent.click(
        [...dialog()!.querySelectorAll("button")].find(
          ({ textContent }) => textContent === "Change my role",
        )!,
      );
      expect(onRoleChange.mock.calls.map((call) => call.slice(0, 2))).toEqual([["ada", "viewer"]]);
    });

    test("invites every address of a pasted list with the least role", async () => {
      const onInvite = vi.fn();
      const root = mount({ onInvite });
      await write(
        root,
        '"Reed, Silas" <silas@acme.io>; mia@acme.io Mia@acme.io\nJo Park <jo@acme.io>',
      );
      await expect.poll(() => chips(root)).toEqual(["silas@acme.io", "mia@acme.io", "jo@acme.io"]);
      await userEvent.click(all(root, "send")[0]!);
      expect(onInvite.mock.calls[0]![0]).toEqual({
        emails: ["silas@acme.io", "mia@acme.io", "jo@acme.io"],
        role: "viewer",
      });
      await expect.poll(() => chips(root)).toEqual([]);
      expect(document.activeElement).toBe(field(root));
    });

    test("sends an address that is still being typed when Send is pressed", async () => {
      const onInvite = vi.fn();
      const root = mount({ onInvite });
      root.style.inlineSize = "22rem";
      await userEvent.type(field(root), "someone.with.longer@company-name.com");
      await userEvent.click(all(root, "send")[0]!);
      expect(onInvite.mock.calls.map(([{ emails }]) => emails)).toEqual([
        ["someone.with.longer@company-name.com"],
      ]);
    });

    test("sends nothing for a held Enter, and once for a double click", async () => {
      const onInvite = vi.fn();
      const root = mount({ onInvite });
      await userEvent.click(field(root));
      await userEvent.keyboard("mia@acme.io{Enter>4/}");
      await expect.poll(() => chips(root)).toEqual(["mia@acme.io"]);
      expect(onInvite).not.toHaveBeenCalled();
      await userEvent.dblClick(all(root, "send")[0]!);
      expect(onInvite).toHaveBeenCalledOnce();
      expect(problems(root)).toEqual([]);
    });

    test("resends one invitation for a double click among the problems", async () => {
      const onResend = vi.fn();
      const root = mount({
        onResend,
        entries: [you, omar, { ...omar, id: "kim", name: "kim@acme.io", email: "kim@acme.io" }],
      });
      await write(root, "omar@acme.io, kim@acme.io");
      await expect.poll(() => problems(root)).toHaveLength(2);
      await userEvent.dblClick(all(root, "problem")[0]!.querySelector("button")!);
      expect(onResend.mock.calls.map(([id]) => id)).toEqual(["omar"]);
    });

    test("shows a role that is not in the roles as it is", () => {
      const root = mount({ entries: [you, { ...lena, role: "auditor" }] });
      expect(roleOf(root, "Lena").selectedOptions[0]!.textContent).toBe("auditor");
    });

    test("says what is wrong with an address and sends nothing until it is right", async () => {
      const onInvite = vi.fn();
      const onResend = vi.fn();
      const root = mount({ onInvite, onResend, domains: ["acme.io"] });
      await userEvent.click(all(root, "send")[0]!);
      await expect.poll(() => problems(root)).toEqual(["Enter an email address."]);
      await write(root, "LENA@acme.io, omar@acme.io, nobody, kim@other.org");
      await expect
        .poll(() => problems(root))
        .toEqual([
          "LENA@acme.io has access already.",
          "omar@acme.io is invited already.Resend",
          "nobody is not an email address.",
        ]);
      expect(root.textContent).toContain("Outside your organization: kim@other.org");
      await userEvent.click(all(root, "send")[0]!);
      expect(onInvite).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(field(root));
      await userEvent.click(all(root, "problem")[1]!.querySelector("button")!);
      expect(onResend.mock.calls[0]![0]).toBe("omar");
      await expect.poll(() => chips(root)).toEqual(["LENA@acme.io", "nobody", "kim@other.org"]);
    });

    test("keeps the addresses that the app could not invite, with the reason", async () => {
      const { promise, answer } = later<{ problems: { email: string; message: string }[] }>();
      const root = mount({ onInvite: () => promise });
      await write(root, "mia@acme.io, jo@acme.io");
      await userEvent.click(all(root, "send")[0]!);
      await expect.poll(() => all(root, "invite")[0]!.ariaBusy).toBe("true");
      answer({ problems: [{ email: "JO@acme.io", message: "This mailbox is full." }] });
      await expect.poll(() => chips(root)).toEqual(["jo@acme.io"]);
      expect(problems(root)).toEqual(["jo@acme.io: This mailbox is full."]);
    });

    test("sends nothing while there are more addresses than allowed", async () => {
      const onInvite = vi.fn();
      const root = mount({ onInvite, maxInvites: 2 });
      await write(root, "mia@acme.io, jo@acme.io, silas@acme.io");
      await expect.poll(() => problems(root)).toHaveLength(1);
      await userEvent.click(all(root, "send")[0]!);
      expect(onInvite).not.toHaveBeenCalled();
      await userEvent.keyboard("{Backspace}");
      await expect.poll(() => problems(root)).toEqual([]);
      await userEvent.click(all(root, "send")[0]!);
      expect(onInvite).toHaveBeenCalledOnce();
    });

    test("gives focus back to the field once a slow invitation is sent", async () => {
      const { promise, answer } = later<void>();
      const root = mount({ onInvite: () => promise });
      await write(root, "mia@acme.io");
      const send = all(root, "send")[0]!;
      send.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => all(root, "invite")[0]!.ariaBusy).toBe("true");
      expect(document.activeElement).toBe(send);
      answer();
      await expect.poll(() => document.activeElement).toBe(field(root));
    });

    test("keeps every address when the invitation is refused", async () => {
      const root = mount({ onInvite: () => ({ error: "No seats left." }) });
      await write(root, "mia@acme.io");
      await userEvent.click(all(root, "send")[0]!);
      await expect.poll(() => problems(root)).toEqual(["No seats left."]);
      expect(chips(root)).toEqual(["mia@acme.io"]);
    });

    test("offers nothing without callbacks", async () => {
      const root = mount({
        onInvite: undefined!,
        onRoleChange: undefined!,
        onRemove: undefined!,
        onResend: undefined!,
      });
      expect(root.querySelector("select, button, input")).toBeNull();
      expect(all(root, "fixed").map(({ textContent }) => textContent)).toEqual([
        "Owner",
        "Editor",
        "Viewer",
      ]);
    });
  });
}

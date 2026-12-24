import type { ToolResult } from "@culmen/core/engines/bridge";

export type CallTool = (tool: string, input: Record<string, unknown>) => Promise<ToolResult>;

interface Row {
  rowId: string;
  packer: string;
  waitingForPerson?: { packer?: string };
}

interface Task {
  prompt: string;
  matches: RegExp;
  run: (call: CallTool) => Promise<string>;
}

const packers = ["Lena Fischer", "Omar Haddad"];

const orders = (count: number) => `${count} ${count === 1 ? "order" : "orders"}`;

const readLate = async (call: CallTool) => {
  await call("showView", { view: "late" });
  const { result } = await call("readRows", { limit: 100 });
  return (result as { rows: readonly Row[] }).rows;
};

const tasks: readonly Task[] = [
  {
    prompt: "Find a packer for the late orders",
    matches: /packer.*late|late.*packer|assign/i,
    run: async (call) => {
      const late = await readLate(call);
      const open = late.filter((row) => !row.packer && !row.waitingForPerson?.packer);
      if (open.length === 0)
        return "Every late order has a packer, or a change that waits for you.";
      const cells = open.map(({ rowId }, at) => ({
        rowId,
        key: "packer",
        value: packers[at % packers.length]!,
      }));
      await call("editCells", { cells });
      return `${orders(open.length)} had no packer. I shared them between **${packers.join("** and **")}**. Nothing is saved until you keep the changes in the list.`;
    },
  },
  {
    prompt: "Email the customers of late orders",
    matches: /e-?mail|tell|write to/i,
    run: async (call) => {
      const late = await readLate(call);
      if (late.length === 0) return "No order is late, so there is nobody to email.";
      const { ok } = await call("emailCustomers", {
        orders: late.map(({ rowId }) => rowId),
        message: "Your order is on its way later than planned. We are sorry for the wait.",
      });
      return ok
        ? `I wrote to the customers of ${orders(late.length)}. Until they leave, you can undo them all here, or one in the timeline of its order.`
        : "I did not send any email.";
    },
  },
  {
    prompt: "Group the orders by packer",
    matches: /group/i,
    run: async (call) => {
      await call("groupBy", { key: "packer" });
      return "The orders are in groups by packer. Orders without a packer have their own group.";
    },
  },
  {
    prompt: "Show the late orders",
    matches: /late|overdue/i,
    run: async (call) => {
      const late = await readLate(call);
      const without = late.filter(({ packer }) => !packer).length;
      return `${orders(late.length)} should have left already, and ${without} of them have no packer yet.`;
    },
  },
];

export const suggestions = tasks.map(({ prompt }) => prompt);

export const answer = async (prompt: string, call: CallTool): Promise<string> => {
  const task = tasks.find(({ matches }) => matches.test(prompt));
  return (
    (await task?.run(call)) ??
    `This assistant is a sample without a model behind it. It can do these:\n\n${suggestions.map((text) => `- ${text}`).join("\n")}`
  );
};

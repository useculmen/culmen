import { commentTarget } from "@culmen/core";
import { groupedCalls } from "@culmen/conformance/samples/tool-call-group";
import type {
  CommentThread,
  FileChange,
  GroupedToolCall,
  MessagePart,
  RunRow,
  RunTimelineRow,
} from "@culmen/core";
import { defineFields } from "@culmen/core/engines/form";
import { createOperator } from "@culmen/core/engines/bridge";
import { createJobList } from "@culmen/core/engines/jobs";
import { createMemoryRows } from "@culmen/core/engines/grid";
import { createMemoryPivot, type PivotLayout } from "@culmen/core/engines/pivot";
import { useState, type ReactNode } from "react";
import { afterEach, beforeEach, expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { AccessList } from "./access-list/access-list.tsx";
import { ActivityLog } from "./activity-log/activity-log.tsx";
import { ChangeHistory } from "./change-history/change-history.tsx";
import { ColorPicker } from "./color-picker/color-picker.tsx";
import { loadPanel } from "./color-picker/load-panel.ts";
import { Conversation } from "./conversation/conversation.tsx";
import { FileChanges } from "./file-changes/file-changes.tsx";
import { PhoneField } from "./phone-field/phone-field.tsx";
import { TextField } from "./text-field/text-field.tsx";
import { PeriodPicker } from "./period-picker/period-picker.tsx";
import { loadPanel as loadPeriodPanel } from "./period-picker/load-panel.ts";
import { Form } from "./form/index.ts";
import { DataImport } from "./data-import/data-import.tsx";
import { List as JobTrayList } from "./job-tray/job-tray.tsx";
import { RepeatField } from "./repeat-field/repeat-field.tsx";
import { Listbox } from "./listbox/listbox.tsx";
import { DataGrid } from "./data-grid/data-grid.tsx";
import type { DataGridColumnProps } from "./data-grid/types.ts";
import { DataTable } from "./data-table/data-table.tsx";
import type { DataTableColumnProps } from "./data-table/types.ts";
import { CommentLayer } from "./comment-layer/comment-layer.tsx";
import { Comments } from "./comments/comments.tsx";
import { DocumentEditor } from "./document-editor/document-editor.tsx";
import { Markdown } from "./markdown/markdown.tsx";
import { MemoryPanel } from "./memory-panel/memory-panel.tsx";
import { List as NotificationList } from "./notification-center/notification-center.tsx";
import { NotificationSettings } from "./notification-settings/notification-settings.tsx";
import { MessageActions } from "./message-actions/message-actions.tsx";
import { MessageFeed } from "./message-feed/message-feed.tsx";
import { MessageParts } from "./message-parts/message-parts.tsx";
import { Message } from "./message/message.tsx";
import { PermissionRules } from "./permission-rules/permission-rules.tsx";
import { PromptEditor } from "./prompt-editor/prompt-editor.tsx";
import { PivotTable } from "./pivot-table/pivot-table.tsx";
import { agreement, loadPdfLibrary } from "@culmen/conformance/samples/pdf";
import { PdfViewer } from "./pdf-viewer/pdf-viewer.tsx";
import { PromptInput } from "./prompt-input/prompt-input.tsx";
import { ReorderList } from "./reorder-list/reorder-list.tsx";
import { RecordList } from "./record-list/record-list.tsx";
import { RequestForm } from "./request-form/request-form.tsx";
import { RequestInbox } from "./request-inbox/request-inbox.tsx";
import { RunTimeline } from "./run-timeline/run-timeline.tsx";
import { OrgChart } from "./org-chart/org-chart.tsx";
import { LogViewer } from "./log-viewer/log-viewer.tsx";
import { RunTree } from "./run-tree/run-tree.tsx";
import { CodeField } from "./code-field/code-field.tsx";
import { componentsDrawn, settle } from "./story-support/drawn.ts";
import { mountWith } from "./story-support/mount.tsx";
import { JsonView } from "./json-view/json-view.tsx";
import { TableOfContents } from "./table-of-contents/table-of-contents.tsx";
import { TagsInput } from "./tags-input/tags-input.tsx";
import { Timeline } from "./timeline/timeline.tsx";
import { TerminalOutput } from "./terminal-output/terminal-output.tsx";
import { Root as Tree } from "./tree/tree.tsx";
import { TreeSelect } from "./tree-select/tree-select.tsx";
import { ToolCallGroup } from "./tool-call-group/tool-call-group.tsx";
import type { TreeItemData } from "./tree/types.ts";
import { VirtualList } from "./virtual-list/virtual-list.tsx";
import { Whiteboard } from "./whiteboard/whiteboard.tsx";
import "@culmen/css/color-picker.css";
import "@culmen/css/conversation.css";
import "@culmen/css/data-grid.css";
import "@culmen/css/data-table.css";
import "@culmen/css/pdf-viewer.css";
import "@culmen/css/document-editor.css";
import "@culmen/css/log-viewer.css";
import "@culmen/css/message-feed.css";
import "@culmen/css/message.css";
import "@culmen/css/period-picker.css";
import "@culmen/css/record-list.css";
import "@culmen/css/repeat-field.css";
import "@culmen/css/phone-field.css";
import "@culmen/css/virtual-list.css";
import "@culmen/css/whiteboard.css";
import "@culmen/tokens/theme.css";

let host: HTMLElement;
let dispose: (() => void) | undefined;

beforeEach(() => {
  host = document.body.appendChild(document.createElement("div"));
  host.className = "culmen";
  host.style.cssText = "display: grid; block-size: 30rem";
});

afterEach(() => {
  dispose?.();
  host.remove();
});

const isQuiet = async () => (await componentsDrawn(() => {})).length === 0;

const show = async <T,>(first: T, view: (given: T) => ReactNode) => {
  const shown = mountWith(first, view, host);
  dispose = shown.dispose;
  await settle();
  await expect.poll(isQuiet).toBe(true);
  return (next: T) => componentsDrawn(() => shown.set(next));
};

const timesDrawn = (drawn: string[], ...names: string[]) =>
  names.map((name) => drawn.filter((each) => each === name).length);

const ten = Array.from({ length: 10 }, (_, index) => index);

const treeItems = (first: string): TreeItemData[] =>
  ten.map((group) => ({
    value: `${group}`,
    label: `Folder ${group}`,
    children: ten.map((leaf) => ({
      value: `${group}-${leaf}`,
      label: group + leaf === 0 ? first : `File ${leaf}`,
    })),
  }));

const runs = (first: RunRow["status"]) =>
  ten.map((group) => ({
    id: `${group}`,
    title: `Run ${group}`,
    kind: "run" as const,
    status: "running" as const,
    start: group,
    spans: [{ start: group, status: "running" as const }],
    children: ten.map((step) => ({
      id: `${group}-${step}`,
      title: `Step ${step}`,
      kind: "run" as const,
      status: group + step === 0 ? first : ("done" as const),
      start: group,
      spans: [{ start: group, end: group + 5, status: "done" as const }],
    })),
  })) satisfies (RunRow & RunTimelineRow)[];

const messages = Array.from({ length: 200 }, (_, index) => ({
  id: `${index}`,
  text: `Message ${index}`,
}));

test("Tree draws only its root for equal items and a new callback", async () => {
  const set = await show({ items: treeItems("Plan") }, ({ items }) => (
    <Tree aria-label="Files" items={items} defaultExpanded={["0"]} onValueChange={() => {}} />
  ));
  const drawn = await set({ items: treeItems("Plan") });
  expect(timesDrawn(drawn, "Root", "Tree", "TreeItem", "Item")).toEqual([1, 0, 0, 0]);
});

test("Tree draws the item that changed and the folder around it", async () => {
  const set = await show(treeItems("Plan"), (items) => (
    <Tree aria-label="Files" items={items} defaultExpanded={["0"]} />
  ));
  expect(timesDrawn(await set(treeItems("Notes")), "Item")).toEqual([2]);
});

const moved = (value: string) => host.querySelector<HTMLElement>(`[data-item="${value}"]`)!;

test("Tree draws the folders that a move changes and the item that comes in", async () => {
  await show(treeItems("Plan"), (items) => (
    <Tree
      aria-label="Files"
      defaultItems={items}
      defaultExpanded={["0", "1"]}
      onItemsChange={() => {}}
    />
  ));
  const press = (value: string, key: string) =>
    componentsDrawn(() =>
      moved(value).dispatchEvent(
        new KeyboardEvent("keydown", { key, altKey: true, bubbles: true }),
      ),
    );
  await expect.poll(() => host.querySelector("[style*='--hold-delay']")).not.toBeNull();
  moved("1-5").focus();
  await settle();
  expect(timesDrawn(await press("1-5", "ArrowUp"), "Item")).toEqual([1]);
  expect(timesDrawn(await press("1-5", "ArrowLeft"), "Item")).toEqual([2]);
});

const team = (title: string) => [
  { id: "lead", name: "Lead" },
  ...Array.from({ length: 10 }, (_, index) => ({
    id: `${index}`,
    name: `Person ${index}`,
    title: index === 4 ? title : "Engineer",
    managerId: "lead",
  })),
];

test("OrgChart draws the person who changed and the manager above", async () => {
  const set = await show(team("Engineer"), (people) => <OrgChart people={people} />);
  expect(timesDrawn(await set(team("Designer")), "Tree", "PersonView")).toEqual([0, 2]);
});

test("RunTree draws the run that changed and the group around it", async () => {
  const set = await show(runs("running"), (items) => <RunTree items={items} />);
  expect(timesDrawn(await set(runs("done")), "Tree", "TreeItem")).toEqual([0, 11]);
});

const refunds = (status: "idle" | "running") =>
  Array.from({ length: 10 }, (_, index) => ({
    id: `${index}`,
    title: `Refund ${index}`,
    undo: { status: index === 4 ? status : "idle" } as const,
  }));

test("ActivityLog draws only the entry whose undo changed", async () => {
  const set = await show(refunds("idle"), (items) => (
    <ActivityLog entries={items} now={() => 0} onUndo={() => {}} onExtend={() => {}} />
  ));
  expect(timesDrawn(await set(refunds("running")), "Entry", "UndoDeadline")).toEqual([1, 1]);
});

test("RunTimeline draws the row that changed", async () => {
  const set = await show(runs("running"), (items) => (
    <RunTimeline items={items} defaultExpanded={["0"]} onValueChange={() => {}} />
  ));
  expect(timesDrawn(await set(runs("done")), "Waterfall", "WaterfallRow")).toEqual([0, 1]);
});

test("RunTimeline draws only the rows still running as time passes", async () => {
  const items = runs("done");
  const set = await show(20, (end) => (
    <RunTimeline items={items} end={end} defaultExpanded={["0"]} />
  ));
  expect(timesDrawn(await set(21), "Waterfall", "WaterfallRow")).toEqual([0, 10]);
});

test("Markdown draws the block that a word streams into", async () => {
  const text = messages.map((message) => message.text).join("\n\n");
  const set = await show(text, (children) => <Markdown streaming>{children}</Markdown>);
  expect(timesDrawn(await set(`${text} more`), "Block")).toEqual([1]);
});

test("Conversation draws no text of the messages above the one that streams", async () => {
  const set = await show("Hello", (last) => (
    <Conversation aria-label="Chat">
      {messages.map(({ id }, index) => (
        <Message key={id} author="Ada" time={index}>
          <Markdown>{index === messages.length - 1 ? last : "Hello"}</Markdown>
        </Message>
      ))}
    </Conversation>
  ));
  expect(timesDrawn(await set("Hello there"), "Block", "Time")).toEqual([1, 0]);
});

const quoteButton = () => host.querySelector<HTMLElement>(".culmen-conversation__quote");

test("Conversation draws no message again to quote from one", async () => {
  await show("Hello", (text) => (
    <Conversation aria-label="Chat" onQuote={() => {}}>
      <Message author="Ada">
        <Markdown>{text}</Markdown>
      </Message>
    </Conversation>
  ));
  await expect.poll(quoteButton).not.toBeNull();
  const drawn = await componentsDrawn(() =>
    getSelection()!.selectAllChildren(host.querySelector("p")!),
  );
  expect(quoteButton()!.hidden).toBe(false);
  expect(timesDrawn(drawn, "Message", "Markdown")).toEqual([0, 0]);
});

const partsOf = (said: string, output: string): MessagePart[] => [
  ...["read", "search"].map((id): MessagePart => ({
    type: "tool-call",
    id,
    tool: id,
    status: "done",
    input: "{}",
  })),
  { type: "tool-call", id: "test", tool: "test", status: "running", input: "{}", output },
  { type: "text", id: "first", text: "Looking at it.", streaming: false },
  { type: "source", id: "guide", title: "Guide", url: "https://a.example/guide" },
  { type: "text", id: "last", text: said, streaming: true },
];

test("MessageParts draws only the part that streams, and the call that changed", async () => {
  const set = await show(partsOf("Hello", "1"), (parts) => (
    <MessageParts parts={parts} math={() => import("temml")} onOpenFile={() => {}} />
  ));
  const names = ["Section", "Block", "ToolCall", "Sources"] as const;
  expect(timesDrawn(await set(partsOf("Hello there", "1")), ...names)).toEqual([1, 1, 0, 0]);
  expect(timesDrawn(await set(partsOf("Hello there", "2")), ...names)).toEqual([1, 0, 1, 0]);
});

test("MessageParts draws no finished code again while the text after it streams", async () => {
  const fence = "```sh\npnpm check\n```\n\n";
  const set = await show(partsOf(`${fence}Then`, "1"), (parts) => <MessageParts parts={parts} />);
  const drawn = await set(partsOf(`${fence}Then build`, "1"));
  expect(timesDrawn(drawn, "Block", "CodeBlock")).toEqual([1, 0]);
});

test("MessageParts draws no text again for a new toolCall", async () => {
  const set = await show(partsOf("Hello", "1"), (parts) => (
    <MessageParts parts={parts} toolCall={({ id }) => <p>{id}</p>} />
  ));
  expect(timesDrawn(await set(partsOf("Hello there", "1")), "Section", "Markdown")).toEqual([2, 1]);
});

const keyOf = ({ id }: { id: string }) => id;

const drawMessage = ({ text }: { text: string }) => <Message author="Ada">{text}</Message>;

const orders = () => ten.map((index) => ({ id: `${index}`, name: `Order ${index}` }));
const orderColumns: DataTableColumnProps<{ id: string; name: string }>[] = [
  { key: "name", header: "Name", sortable: true },
];

test("DataTable draws only the row that changes or that a person selects", async () => {
  const set = await show(orders(), (data) => (
    <DataTable caption="Orders" data={data} columns={orderColumns} getRowId={keyOf} selectable />
  ));
  expect(timesDrawn(await set(orders()), "DataRow")).toEqual([0]);
  const [first, ...others] = orders();
  const changed = await set([{ ...first!, name: "Order A" }, ...others]);
  expect(timesDrawn(changed, "DataRow")).toEqual([1]);
  const selected = await componentsDrawn(() =>
    host.querySelector<HTMLElement>('tbody input[type="checkbox"]')!.click(),
  );
  expect(timesDrawn(selected, "DataRow")).toEqual([1]);
});

test("DataTable draws each row once when its columns fold, and one when a person selects it", async () => {
  host.style.inlineSize = "48rem";
  const columns: typeof orderColumns = [...orderColumns, { key: "id", header: "Order" }];
  const folding = columns.map((column) => ({ ...column, essential: column.key === "name" }));
  const set = await show(orders(), (data) => (
    <DataTable caption="Orders" data={data} columns={folding} getRowId={keyOf} selectable />
  ));
  const folded = await componentsDrawn(() => {
    host.style.inlineSize = "22rem";
  });
  expect(host.querySelectorAll(".culmen-data-table__folded")).toHaveLength(10);
  expect(timesDrawn(folded, "DataRow", "FoldedRow")).toEqual([10, 10]);
  expect(timesDrawn(await set(orders()), "DataRow", "FoldedRow")).toEqual([0, 0]);
  const selected = await componentsDrawn(() =>
    host.querySelector<HTMLElement>('tbody input[type="checkbox"]')!.click(),
  );
  expect(timesDrawn(selected, "DataRow", "FoldedRow")).toEqual([1, 1]);
});

test("RecordList draws no row that a search leaves in place", async () => {
  await show(orders(), (rows) => (
    <RecordList
      label="Orders"
      rows={rows}
      columns={orderColumns}
      getRowId={keyOf}
      searchKeys={["name"]}
    >
      {(table) => <DataTable {...table} />}
    </RecordList>
  ));
  const field = host.querySelector<HTMLInputElement>('input[type="search"]')!;
  const type = (text: string) =>
    componentsDrawn(() => {
      field.value = text;
      field.dispatchEvent(new InputEvent("input", { bubbles: true }));
    });
  const everyRow = await type("o");
  expect(everyRow).toContain("SearchBox");
  expect(timesDrawn(everyRow, "DataRow")).toEqual([0]);
  expect(timesDrawn(await type("order 1"), "DataRow")).toEqual([0]);
  expect(host.querySelectorAll("tbody tr")).toHaveLength(1);
});

test("MessageFeed draws only the message that arrives or streams", async () => {
  const set = await show(messages, (items) => (
    <MessageFeed aria-label="Chat" items={items} itemKey={keyOf}>
      {drawMessage}
    </MessageFeed>
  ));
  const arrived = await set([...messages, { id: "new", text: "New" }]);
  expect(timesDrawn(arrived, "Message")).toEqual([1]);
  const streamed = await set([...messages, { id: "new", text: "New and longer" }]);
  expect(timesDrawn(streamed, "Message")).toEqual([1]);
});

test("MessageActions draws no button for a word that streams in", async () => {
  const draw = await show("The offsite", (copyText) => (
    <MessageActions aria-label="Response actions" copyText={copyText} />
  ));
  expect(await draw("The offsite is")).not.toContain("IconButton");
});

test("PromptInput draws nothing inside it for a letter", async () => {
  await show(null, () => <PromptInput aria-label="Prompt" />);
  const field = host.querySelector("textarea")!;
  field.value = "a";
  const drawn = await componentsDrawn(() =>
    field.dispatchEvent(new InputEvent("input", { bubbles: true })),
  );
  field.value = "ab";
  const next = await componentsDrawn(() =>
    field.dispatchEvent(new InputEvent("input", { bubbles: true })),
  );
  expect(timesDrawn(drawn, "PromptInput")).toEqual([1]);
  expect(next).toEqual(["PromptInput"]);
});

test("CodeField draws only the line that changed", async () => {
  const code = ten.map((index) => `line ${index}`).join("\n");
  await show(null, () => <CodeField label="Query" language="sql" defaultValue={code} />);
  const field = host.querySelector("textarea")!;
  const drawn = await componentsDrawn(() => {
    field.value = `${code}0`;
    field.dispatchEvent(new InputEvent("input", { bubbles: true }));
  });
  expect(timesDrawn(drawn, "CodeField", "Line")).toEqual([1, 1]);
});

test("PdfViewer draws its search for a letter, and not its page field", async () => {
  await show(null, () => (
    <PdfViewer fileName="agreement.pdf" src={agreement()} library={loadPdfLibrary} />
  ));
  await expect.poll(() => host.querySelector(".culmen-pdf-viewer__text span")).not.toBeNull();
  host.querySelector<HTMLElement>(".culmen-pdf-viewer__find")!.click();
  await expect.poll(isQuiet).toBe(true);
  const drawn = await componentsDrawn(() => document.execCommand("insertText", false, "a"));
  expect(drawn).toContain("PdfSearch");
  expect(drawn).not.toContain("PageField");
});

const choices = () => ten.map((index) => ({ value: `${index}`, label: `Choice ${index}` }));

test("Listbox draws no option for equal items", async () => {
  const set = await show(choices(), (items) => (
    <Listbox label="Choice" items={items} onValueChange={() => {}} />
  ));
  expect(timesDrawn(await set(choices()), "Option", "ListboxItem")).toEqual([0, 0]);
});

test("TagsInput draws only the tag that is new", async () => {
  const set = await show(["Red", "Green"], (value) => (
    <TagsInput label="Colors" value={value} onValueChange={() => {}} />
  ));
  expect(timesDrawn(await set(["Red", "Green"]), "TagsInput", "Tag")).toEqual([1, 0]);
  expect(timesDrawn(await set(["Red", "Green", "Blue"]), "Tag")).toEqual([1]);
});

const drawCall = ({ tool }: GroupedToolCall) => <p>{tool}</p>;

test("ToolCallGroup draws only the call that changed", async () => {
  const set = await show(groupedCalls("done", "running"), (calls) => (
    <ToolCallGroup calls={calls}>{drawCall}</ToolCallGroup>
  ));
  expect(timesDrawn(await set(groupedCalls("done", "running")), "Call")).toEqual([0]);
  expect(timesDrawn(await set(groupedCalls("done", "failed")), "Call")).toEqual([1]);
});

const events = (last: string) =>
  ten.map((index) => ({
    id: `${index}`,
    time: `2026-01-01T0${index}:00:00Z`,
    title: index === 9 ? last : `Event ${index}`,
  }));

const sectionItems = () =>
  ten.map((index) => ({ id: `section-${index}`, label: `Section ${index}` }));

test("TableOfContents draws the section that is reached and the one that is left", async () => {
  const set = await show(0, (at) => (
    <TableOfContents items={sectionItems()} current={`section-${at}`} />
  ));
  expect(timesDrawn(await set(4), "TableOfContents", "ContentsLink")).toEqual([1, 2]);
});

test("JsonView draws the branch that opens and its entries", async () => {
  const value = { people: ten.map((index) => ({ index })), names: ten };
  const set = await show(["/names"], (expanded) => (
    <JsonView aria-label="People" value={value} expanded={expanded} />
  ));
  expect(timesDrawn(await set(["/names", "/people"]), "RowView", "Entry")).toEqual([11, 10]);
  expect(timesDrawn(await set(["/names", "/people", "/people/4"]), "Entry")).toEqual([1]);
});

test("Timeline draws only the event that changed", async () => {
  const set = await show(events("Paid"), (items) => <Timeline events={items} />);
  expect(timesDrawn(await set(events("Paid")), "Timeline", "EventRow")).toEqual([1, 0]);
  expect(timesDrawn(await set(events("Refunded")), "EventRow")).toEqual([1]);
});

test("ColorPicker draws its open panel for a new color and not the popup around it", async () => {
  await loadPanel();
  const set = await show("#0ea5e9", (value) => (
    <ColorPicker label="Color" value={value} onValueChange={() => {}} />
  ));
  host.querySelector("button")!.click();
  await expect.poll(() => document.querySelector(".culmen-color-picker__panel")).not.toBeNull();
  await expect.poll(isQuiet).toBe(true);
  const drawn = await set("#16a34a");
  expect(timesDrawn(drawn, "ColorPopup", "Picker")).toEqual([0, 1]);
});

test("PhoneField draws itself for a typed digit and not its list of countries", async () => {
  await show("+1415555", (value) => (
    <PhoneField
      label="Phone"
      defaultValue={value}
      numbers={() => import("libphonenumber-js/min")}
      onValueChange={() => {}}
    />
  ));
  const input = host.querySelector("input")!;
  await expect.poll(() => input.value).toBe("(415) 555");
  host.querySelector("button")!.click();
  await expect.poll(() => document.querySelector('[role="option"]')).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => document.querySelector('[role="option"]')).toBeNull();
  input.focus();
  await expect.poll(isQuiet).toBe(true);
  const drawn = await componentsDrawn(() => {
    input.value = "4155552";
    input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  });
  expect(timesDrawn(drawn, "PhoneField", "Field", "CountryList")).toEqual([1, 1, 0]);
});

test("a grouped TextField draws nothing for a typed digit", async () => {
  await show("1234", (value) => <TextField label="Card" groups={4} defaultValue={`${value}5`} />);
  const input = host.querySelector("input")!;
  await expect.poll(() => input.value).toBe("1234 5");
  await expect.poll(isQuiet).toBe(true);
  const drawn = await componentsDrawn(() => {
    input.value = "123456";
    input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  });
  expect(input.value).toBe("1234 56");
  expect(timesDrawn(drawn, "TextField", "GroupedInput")).toEqual([0, 0]);
});

test("PeriodPicker draws nothing for a typed letter and two options for an arrow key", async () => {
  await loadPeriodPanel();
  await show("2026-08", (value) => <PeriodPicker label="Month" defaultValue={value} />);
  const input = host.querySelector("input")!;
  expect(
    await componentsDrawn(() => {
      input.value = "Dec";
      input.dispatchEvent(new InputEvent("input", { bubbles: true }));
    }),
  ).toEqual([]);
  input.value = "August 2026";
  host.querySelector<HTMLElement>(".culmen-date-picker__trigger")!.click();
  await expect.poll(() => document.activeElement?.getAttribute("role")).toBe("gridcell");
  await expect.poll(isQuiet).toBe(true);
  const drawn = await componentsDrawn(() =>
    document.activeElement!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
    ),
  );
  expect(timesDrawn(drawn, "PeriodPicker", "PeriodOption")).toEqual([0, 2]);
});

test("RepeatField draws itself and each part once for a typed number", async () => {
  await show("FREQ=WEEKLY", (value) => <RepeatField label="Repeats" defaultValue={value} />);
  const input = host.querySelector<HTMLInputElement>(".culmen-number-field__input")!;
  const drawn = await componentsDrawn(() => userEvent.fill(input, "2"));
  expect(host.querySelector("output")!.textContent).toBe("Every 2 weeks");
  expect(timesDrawn(drawn, "RepeatField", "Interval", "Weekdays", "End")).toEqual([1, 1, 1, 1]);
});

test("VirtualList draws the rows that scroll into view and the row that is now first", async () => {
  await show(messages, (items) => (
    <VirtualList aria-label="Log" items={items} itemKey={keyOf} estimateSize={40} overscan={0}>
      {({ text }) => <div style={{ blockSize: 40 }}>{text}</div>}
    </VirtualList>
  ));
  const list = host.querySelector<HTMLElement>(".culmen-virtual-list")!;
  const drawn = await componentsDrawn(() => list.scrollBy({ top: 80, behavior: "instant" }));
  expect(timesDrawn(drawn, "VirtualRows", "ListRow", "RowContent")).toEqual([1, 3, 2]);
});

const jobLines = (count: number) =>
  Array.from({ length: count }, (_, id) => ({ id: `${id}`, text: `Job ${id}` }));

test("LogViewer draws only the lines that arrive or hold the search", async () => {
  const set = await show({ count: 10, query: "" }, ({ count, query }) => (
    <LogViewer live aria-label="Jobs" lines={jobLines(count)} query={query} />
  ));
  expect(timesDrawn(await set({ count: 11, query: "" }), "LogViewer", "Line")).toEqual([1, 1]);
  expect(timesDrawn(await set({ count: 11, query: "10" }), "Part")).toEqual([2]);
});

const rules = (decision: "ask" | "deny") =>
  ten.map((id) => ({ id: `${id}`, title: `Rule ${id}`, decision: id === 3 ? decision : "ask" }));

test("AccessList draws only the entry that changes", async () => {
  const set = await show("viewer", (role) => (
    <AccessList
      label="People"
      entries={Array.from({ length: 200 }, (_, id) => ({
        id: `${id}`,
        kind: "person" as const,
        name: `Person ${id}`,
        role: id === 0 ? role : "editor",
      }))}
      roles={[
        { value: "editor", label: "Editor" },
        { value: "viewer", label: "Viewer" },
      ]}
      onRoleChange={() => {}}
      onRemove={() => {}}
    />
  ));
  expect(timesDrawn(await set("editor"), "Row")).toEqual([1]);
});

test("PermissionRules draws only the rule that changes", async () => {
  const set = await show<"ask" | "deny">("ask", (decision) => (
    <PermissionRules items={rules(decision)} onDecisionChange={() => {}} onRemove={() => {}} />
  ));
  expect(timesDrawn(await set("deny"), "Rule")).toEqual([1]);
});

const newsItems = (unread: number) =>
  ten.map((id) => ({
    id: `${id}`,
    title: `Item ${id}`,
    time: "2026-03-12T10:00:00Z",
    unread: id === unread,
  }));

test("NotificationCenter draws only the notification that changes", async () => {
  const set = await show(0, (unread) => (
    <NotificationList
      items={newsItems(unread)}
      onReadChange={() => new Promise(() => {})}
      onReadAll={() => {}}
      onAction={() => {}}
    />
  ));
  expect(timesDrawn(await set(0), "Row")).toEqual([0]);
  expect(timesDrawn(await set(-1), "Row")).toEqual([1]);
  const pressed = await componentsDrawn(() =>
    host.querySelector<HTMLElement>(".culmen-notification-center__read")!.click(),
  );
  expect(timesDrawn(pressed, "Row")).toEqual([1]);
});

const noticeTopics = (isOn: boolean) =>
  ten.map((id) => ({
    id: `${id}`,
    label: `Topic ${id}`,
    choices: [{ way: "email", on: id === 3 && isOn }],
  }));

test("NotificationSettings draws only the topic that changes or that a person presses", async () => {
  const set = await show(false, (isOn) => (
    <NotificationSettings
      label="Notifications"
      ways={[{ value: "email", label: "Email" }]}
      topics={noticeTopics(isOn)}
      onChoiceChange={() => new Promise(() => {})}
    />
  ));
  expect(timesDrawn(await set(false), "Topic")).toEqual([0]);
  expect(timesDrawn(await set(true), "Topic")).toEqual([1]);
  const pressed = await componentsDrawn(() => host.querySelector("input")!.click());
  expect(timesDrawn(pressed, "Topic")).toEqual([1]);
});

test("MemoryPanel draws only the memory that changes", async () => {
  const set = await show("First", (first) => (
    <MemoryPanel
      items={ten.map((id) => ({ id: `${id}`, text: id === 0 ? first : `Memory ${id}` }))}
      onEdit={() => {}}
      onForget={() => {}}
    />
  ));
  expect(timesDrawn(await set("Second"), "Row")).toEqual([1]);
});

test("JobTray.List draws only the job whose progress moves", async () => {
  const list = createJobList();
  const jobs = ten.map((id) => list.add({ title: `Job ${id}`, total: 100, done: 1 }));
  await show(null, () => <JobTrayList list={list} />);
  const drawn = await componentsDrawn(() => jobs[3]!.update({ done: 2 }));
  expect(timesDrawn(drawn, "Row")).toEqual([1]);
  expect(timesDrawn(drawn, "Panel")).toEqual([0]);
});

test("DataImport draws only the column that is matched and the value that is typed", async () => {
  const fields = defineFields([
    { name: "name", label: "Name", type: "text" },
    { name: "city", label: "City", type: "text" },
    ...ten.map((at) => ({ name: `f${at}`, label: `Field ${at}`, type: "number" }) as const),
  ]);
  const cells = ["Ada", ...ten.map((at) => (at === 0 ? "none" : at === 1 ? "few" : "1"))];
  const table = {
    header: ["Name", "Field 0", "Field 1", ...ten.slice(2).map((at) => `Extra ${at}`)],
    rows: [cells, cells],
  };
  await show(null, () => (
    <DataImport label="Import" fields={fields} table={table} onImport={() => {}} />
  ));
  const matched = await componentsDrawn(() => {
    const select = host.querySelectorAll<HTMLSelectElement>(
      ".culmen-data-import__columns select",
    )[3]!;
    select.value = "city";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  expect(timesDrawn(matched, "Column", "MatchStep", "DataImport")).toEqual([1, 0, 0]);
  host.querySelector<HTMLElement>(".culmen-data-import__next")!.click();
  await expect
    .poll(() => host.querySelectorAll(".culmen-data-import__replace input").length)
    .toBe(2);
  await expect.poll(() => host.querySelector(".culmen-data-grid__cell")).not.toBeNull();
  await expect.poll(isQuiet).toBe(true);
  const typed = await componentsDrawn(() => {
    const input = host.querySelector<HTMLInputElement>(".culmen-data-import__replace input")!;
    input.focus();
    document.execCommand("insertText", false, "4");
  });
  expect(timesDrawn(typed, "Replace", "Problem", "FixStep", "Rows")).toEqual([1, 0, 0, 0]);
});

test("DataImport draws only the row that is skipped, and the row that a check finds wrong", async () => {
  const fields = defineFields([
    { name: "name", label: "Name", type: "text" },
    { name: "seats", label: "Seats", type: "integer" },
  ]);
  const table = {
    header: ["Name", "Seats"],
    rows: ten.map((at) => [`Team ${at}`, at === 9 ? "many" : "1"]),
  };
  const operator = createOperator({ allow: () => true });
  onTestFinished(operator.destroy);
  let answer: ((found: { row: number; message: string }[]) => void) | undefined;
  const check = (rows: readonly { name?: string }[]) =>
    rows.length > 1
      ? []
      : new Promise<{ row: number; message: string }[]>((resolve) => {
          answer = resolve;
        });
  await show(null, () => (
    <DataImport
      label="Import"
      fields={fields}
      table={table}
      onImport={() => {}}
      check={check}
      defaultStep="fix"
      operator={operator}
    />
  ));
  const rows = () => host.querySelectorAll(".culmen-data-grid__row").length;
  await expect.poll(rows).toBe(2);
  host.querySelector<HTMLElement>(".culmen-data-import__tools input")!.click();
  await expect.poll(rows).toBe(11);
  await expect.poll(isQuiet).toBe(true);
  const agent = operator.agent({ id: "helper" });
  const run = async (name: string, input: Record<string, unknown>) => {
    await expect.poll(() => agent.tools().some((tool) => tool.name === name)).toBe(true);
    await agent
      .tools()
      .find((tool) => tool.name === name)!
      .run(input);
  };
  const skipped = await componentsDrawn(() => run("skipRows", { rows: [4] }));
  expect(timesDrawn(skipped, "Line", "Rows")).toEqual([1, 0]);
  await run("fixCells", { cells: [{ row: 6, field: "seats", text: "2" }] });
  await expect.poll(() => answer).toBeDefined();
  await expect.poll(isQuiet).toBe(true);
  const checked = await componentsDrawn(() => answer!([{ row: 0, message: "Taken." }]));
  expect(timesDrawn(checked, "Line", "Rows")).toEqual([1, 0]);
});

const noteEntries = (value: string) =>
  ten.map((at) => ({
    id: `${at}`,
    time: `2026-03-09T0${9 - at}:00Z`,
    changes: [{ field: "note", before: "Old", after: at === 3 ? value : "New" }],
  }));

test("ChangeHistory draws only the entry that changes", async () => {
  const set = await show(noteEntries("First"), (given) => (
    <ChangeHistory label="Note history" entries={given} onRestore={() => {}} />
  ));
  expect(timesDrawn(await set(noteEntries("First")), "Entry")).toEqual([0]);
  expect(timesDrawn(await set(noteEntries("Second")), "Entry")).toEqual([1]);
});

test("TerminalOutput draws only the text that arrives", async () => {
  const escape = String.fromCharCode(27);
  const print = (count: number) =>
    Array.from({ length: count }, (_, index) => `${escape}[32mPASS${escape}[0m ${index}\n`).join(
      "",
    );
  const set = await show(20, (count) => <TerminalOutput output={print(count)} />);
  expect(timesDrawn(await set(21), "Segment")).toEqual([2]);
});

const type = (field: HTMLElement, text: string) => () => {
  field.focus();
  document.execCommand("insertText", false, text);
};

const longText = ten.map((part) => `## Part ${part}\n\nThe launch moves.\n`).join("\n");

function ControlledDocument() {
  const [text, setText] = useState(longText);
  return <DocumentEditor aria-label="Notes" value={text} onValueChange={setText} />;
}

test("DocumentEditor draws neither its toolbar nor its page for a letter", async () => {
  await show(null, () => <ControlledDocument />);
  await expect.poll(() => host.querySelector('[contenteditable="true"]')).not.toBeNull();
  const field = host.querySelector<HTMLElement>('[contenteditable="true"]')!;
  await componentsDrawn(type(field, "a"));
  await expect.poll(isQuiet).toBe(true);
  const drawn = await componentsDrawn(type(field, "b"));
  expect(timesDrawn(drawn, "ControlledDocument", "Bars", "EditorToolbar", "Page")).toEqual([
    1, 0, 0, 0,
  ]);
});

test("PromptEditor draws only its field for a letter", async () => {
  await show(null, () => <PromptEditor aria-label="Prompt" />);
  const field = host.querySelector<HTMLElement>("[contenteditable]")!;
  await componentsDrawn(type(field, "a"));
  await expect.poll(isQuiet).toBe(true);
  expect(await componentsDrawn(type(field, "b"))).toEqual(["FormInput"]);
});

const threads = (first: string): CommentThread[] =>
  ten.map((id) => ({
    id: `${id}`,
    about: `Part ${id}`,
    comments: [{ id: "1", author: "Maya", time: "10:24", body: id === 0 ? first : "Fine" }],
  }));

test("Comments draws the thread that changed", async () => {
  const set = await show(threads("One"), (given) => (
    <Comments threads={given} onAdd={() => {}} onResolve={() => {}} />
  ));
  expect(await set(threads("One"))).toEqual(["Changing", "Comments"]);
  const changed = await set(threads("Two"));
  expect(timesDrawn(changed, "Thread")).toEqual([1]);
});

const targets = ten.map((id) => <p key={id} {...commentTarget(`${id}`, `Part ${id}`)} />);

const pinned = (first: string) =>
  ten.map((id) => ({
    id: `${id}`,
    target: `${id}`,
    comments: [{ author: id === 0 ? first : "Maya" }],
  }));

test("CommentLayer draws the pin that changed, and no target to pick", async () => {
  const set = await show(pinned("Maya"), (given) => (
    <CommentLayer threads={given} defaultPicking>
      {targets}
    </CommentLayer>
  ));
  expect(await set(pinned("Maya"))).toEqual(["Changing", "CommentLayer"]);
  expect(timesDrawn(await set(pinned("Ben")), "Mark", "Pick")).toEqual([1, 0]);
});

const fileChanges = (additions: number): FileChange[] =>
  ten.map((index) => ({
    path: `src/${index}.ts`,
    status: "modified",
    additions: index === 0 ? additions : 1,
  }));

test("FileChanges draws only the file that changed", async () => {
  const set = await show(fileChanges(1), (files) => (
    <FileChanges files={files} onSelect={() => {}} />
  ));
  expect(timesDrawn(await set(fileChanges(1)), "File")).toEqual([0]);
  expect(timesDrawn(await set(fileChanges(2)), "File")).toEqual([1]);
});

const pivotFields = () => [
  { key: "shop", label: "Shop" },
  { key: "sold", label: "Sold", type: "number" as const },
];

test("PivotTable draws only itself for equal fields in new objects", async () => {
  await import("./pivot-table/pivot-menu.tsx");
  const source = createMemoryPivot({ rows: ten.map((sold) => ({ shop: `Shop ${sold}`, sold })) });
  const layout: PivotLayout = {
    rows: ["shop"],
    columns: [],
    measures: [{ key: "sold", summary: "sum" }],
  };
  const set = await show(pivotFields(), (given) => (
    <PivotTable aria-label="Sales" source={source} fields={given} layout={layout} />
  ));
  await expect.poll(() => host.textContent).toContain("Shop 9");
  await expect.poll(isQuiet).toBe(true);
  const drawn = await set(pivotFields());
  expect(timesDrawn(drawn, "PivotTable", "PivotFields", "GridHead", "CellView")).toEqual([
    1, 0, 0, 0,
  ]);
});

const requests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `${index}`,
    title: `Request ${index}`,
    kind: "approval" as const,
  }));

test("RequestInbox draws the request that arrives and the two that open and close", async () => {
  const set = await show({ count: 10, open: "0" }, ({ count, open }) => (
    <RequestInbox items={requests(count)} value={open} onValueChange={() => {}} />
  ));
  expect(timesDrawn(await set({ count: 11, open: "0" }), "Request")).toEqual([1]);
  expect(timesDrawn(await set({ count: 11, open: "3" }), "Request")).toEqual([2]);
});

test("RequestForm draws only the field whose problem goes away", async () => {
  const fields = ten.map(
    (index) =>
      ({ name: `${index}`, label: `Field ${index}`, type: "text", required: true }) as const,
  );
  await show(null, () => <RequestForm title="Set up" fields={fields} />);
  await componentsDrawn(() => host.querySelector("form")!.requestSubmit());
  const field = host.querySelector("input")!;
  field.value = "a";
  const drawn = await componentsDrawn(() =>
    field.dispatchEvent(new InputEvent("input", { bubbles: true })),
  );
  expect(timesDrawn(drawn, "FormControl")).toEqual([1]);
});

const texts = ten.map(
  (index) => ({ name: `${index}`, label: `Field ${index}`, type: "text" }) as const,
);

test("Form draws only the field that a person types in", async () => {
  await show(null, () => <Form fields={texts} onSave={() => {}} />);
  const field = host.querySelector("input")!;
  await componentsDrawn(type(field, "a"));
  const drawn = await componentsDrawn(type(field, "b"));
  expect(field.value).toBe("ab");
  expect(drawn).toEqual(["FormField", "TextControl"]);
});

test("Form draws no field for equal fields in new objects", async () => {
  const set = await show(texts, (fields) => <Form fields={fields} onSave={() => {}} />);
  const drawn = await set(texts.map((field) => ({ ...field })));
  expect(timesDrawn(drawn, "WholeForm", "FormField")).toEqual([1, 0]);
});

test("TreeSelect draws no item for equal items and a new callback", async () => {
  const set = await show(treeItems("Plan"), (items) => (
    <TreeSelect label="Folder" items={items} defaultOpen onValueChange={() => {}} />
  ));
  expect(document.querySelectorAll("[role=treeitem]")).toHaveLength(10);
  const drawn = await set(treeItems("Plan"));
  expect(timesDrawn(drawn, "TreeSelect", "TreeItem", "Item")).toEqual([1, 0, 0]);
});

test("a Whiteboard draws only the object that moved", async () => {
  await show(null, () => (
    <Whiteboard
      defaultBoard={{
        version: 1,
        objects: Array.from({ length: 20 }, (_, index) => ({
          id: `${index}`,
          kind: "note",
          order: `a${String(index).padStart(2, "0")}V`,
          x: 100 * (index % 5),
          y: 100 * Math.floor(index / 5),
          width: 80,
          height: 80,
        })),
      }}
    />
  ));
  const object = host.querySelector<HTMLElement>("[data-object='7']")!;
  object.focus();
  await settle();
  const drawn = await componentsDrawn(() => {
    object.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowUp", altKey: true, bubbles: true }),
    );
  });
  expect(object.style.transform).toBe("translate(200px, 92px)");
  expect(timesDrawn(drawn, "ObjectPart")).toEqual([1]);
});

const boardPeople = (x: number, selection: string[]) => [
  { id: "mira", name: "Mira", pointer: { x, y: 40 }, selection },
  { id: "tom", name: "Tom", pointer: { x: 0, y: 0 }, selection: ["c"] },
];

test("a Whiteboard draws only the person who moved and what they selected", async () => {
  const board = {
    version: 1 as const,
    objects: ["a", "b", "c"].map((id, index) => ({
      id,
      kind: "note" as const,
      order: `a${index}`,
      x: 100 * index,
      y: 0,
      width: 80,
      height: 80,
    })),
  };
  const set = await show(boardPeople(20, ["a"]), (given) => (
    <Whiteboard board={board} people={given} />
  ));
  const pointed = await set(boardPeople(60, ["a"]));
  expect(timesDrawn(pointed, "PersonPart", "ObjectParts", "ObjectPart")).toEqual([1, 0, 0]);
  const chosen = await set(boardPeople(60, ["b"]));
  expect(timesDrawn(chosen, "PersonPart", "ObjectPart")).toEqual([1, 2]);
});

const steps = Array.from({ length: 100 }, (_, index) => ({
  id: `${index}`,
  label: `Step ${index}`,
}));

test("ReorderList draws no row again for one move among 100", async () => {
  const set = await show(steps, (items) => <ReorderList items={items} />);
  const drawn = await set(steps.toSpliced(50, 1).toSpliced(40, 0, { ...steps[50]! }));
  expect(timesDrawn(drawn, "ReorderList", "RowParts", "ActionMenu")).toEqual([1, 0, 0]);
  const button = host.querySelector<HTMLElement>('[aria-label="Move Step 40"]')!;
  button.focus();
  await settle();
  const pressed = await componentsDrawn(() =>
    button.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", altKey: true, bubbles: true }),
    ),
  );
  expect(timesDrawn(pressed, "RowParts", "RowContent")).toEqual([0, 0]);
});

const gridRows = createMemoryRows({ rows: orders(), getRowId: keyOf });
const gridColumns: DataGridColumnProps<{ id: string; name: string }>[] = [
  { key: "id", header: "Id", width: 6, pin: "start" },
  { key: "name", header: "Name", width: 10, pin: "start", cell: (value) => String(value) },
];

test("DataGrid draws no row while a person resizes a column", async () => {
  await show(null, () => (
    <DataGrid aria-label="Orders" source={gridRows} columns={gridColumns} columnResize />
  ));
  const handle = host.querySelector<HTMLElement>(".culmen-data-grid__resize")!;
  const point = (name: string, clientX: number) => () =>
    handle.dispatchEvent(
      new PointerEvent(name, { bubbles: true, isPrimary: true, pointerId: 1, clientX }),
    );
  point("pointerdown", 100)();
  const template = () =>
    host
      .querySelector<HTMLElement>(".culmen-data-grid")!
      .style.getPropertyValue("--culmen-data-grid-columns");
  const names = ["GridHead", "Line", "CellView"] as const;
  expect(timesDrawn(await componentsDrawn(point("pointermove", 116)), ...names)).toEqual([1, 0, 0]);
  expect(template()).toBe("7rem 10rem");
  expect(timesDrawn(await componentsDrawn(point("pointermove", 132)), ...names)).toEqual([0, 0, 0]);
  expect(template()).toBe("8rem 10rem");
  const ended = await componentsDrawn(point("pointerup", 132));
  expect(timesDrawn(ended, ...names)).toEqual([1, 0, 0]);
  expect(template()).toBe("8rem 10rem");
});

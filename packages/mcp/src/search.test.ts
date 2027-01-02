import { expect, test } from "vitest";
import { loadCatalog } from "./catalog.ts";
import { search, unknownWords } from "./query.ts";

const catalog = await loadCatalog();

const everyday: Record<string, string> = {
  modal: "Dialog",
  "confirm delete": "AlertDialog",
  "side panel": "Drawer",
  sheet: "Drawer",
  "bottom sheet": "Drawer",
  dropdown: "Select Menu",
  "dropdown menu": "Menu",
  "context menu": "Menu",
  "date input": "DatePicker",
  "date range": "DateRangePicker",
  snackbar: "Toast",
  notification: "Toast NotificationCenter",
  banner: "Alert",
  callout: "Alert",
  chip: "Badge TagsInput",
  tag: "Badge TagsInput",
  pill: "Badge",
  loading: "Spinner Skeleton",
  "loading spinner": "Spinner",
  "progress bar": "Progress",
  chat: "Conversation MessageFeed",
  "chat input": "PromptInput",
  "chat message": "Message",
  "message list": "Conversation MessageFeed",
  typeahead: "Autocomplete Combobox",
  "searchable select": "Combobox",
  "multi select": "Combobox",
  "search box": "TextField Autocomplete",
  "search input": "TextField Autocomplete",
  textarea: "TextArea",
  "text input": "TextField",
  input: "TextField",
  "number input": "NumberField",
  "file input": "FileUpload",
  "file upload": "FileUpload",
  "drag and drop upload": "FileUpload",
  "toggle switch": "Switch",
  "radio buttons": "RadioGroup",
  "kanban board": "Board",
  kanban: "Board",
  spreadsheet: "DataGrid",
  "editable table": "DataGrid",
  "sortable table": "DataTable",
  "data table with filters": "DataTable",
  "simple table": "Table",
  "list of rows": "RecordList Item",
  list: "Item RecordList",
  "list item": "Item",
  "bar chart": "Chart",
  "line chart": "Chart",
  "pie chart": "Chart",
  "kpi card": "Stat",
  metric: "Stat",
  "stat card": "Stat",
  "key value pairs": "DescriptionList",
  "empty state": "Empty",
  "error page": "LoadState Empty",
  "login form": "SignIn",
  "sign up form": "SignIn Form",
  "settings page": "Form NotificationSettings",
  wizard: "Stepper",
  "multi step form": "Stepper Form",
  "tool approval": "ApprovalRequest",
  "human in the loop": "ApprovalRequest",
  "approve or deny": "ApprovalRequest",
  "agent thinking": "Reasoning",
  "chain of thought": "Reasoning",
  "tool call": "ToolCall",
  "agent steps": "Plan",
  "todo list": "Checklist Plan",
  tasks: "Checklist",
  diff: "DiffView",
  "code editor": "CodeField",
  "code block": "CodeBlock",
  "rich text editor": "DocumentEditor",
  "markdown editor": "DocumentEditor",
  "render markdown": "Markdown",
  "stream markdown": "Markdown",
  "generative ui": "GenerativeMarkdown A2uiSurface",
  "navigation sidebar": "Sidebar",
  "top nav": "NavigationMenu",
  header: "PageHeader AppShell",
  "page layout": "AppShell",
  tabs: "Tabs",
  filter: "FilterBar",
  tooltip: "Tooltip",
  popover: "Popover",
  "info popup": "Popover HoverCard Tooltip",
  avatar: "Avatar",
  "user profile": "Avatar",
  "calendar events": "Scheduler",
  "event calendar": "Scheduler",
  gantt: "Gantt",
  "org chart": "OrgChart",
  "tree view": "Tree",
  "file tree": "Tree",
  "workflow builder": "FlowCanvas",
  "node graph": "FlowCanvas",
  log: "LogViewer ActivityLog",
  "activity feed": "ActivityLog Timeline",
  "audit log": "ActivityLog ChangeHistory",
  "version history": "ChangeHistory MessageVersions",
  pdf: "PdfViewer",
  "image gallery": "Carousel MediaViewer",
  lightbox: "MediaViewer",
  "video player": "MediaViewer",
  "audio player": "AudioClip",
  voice: "VoiceInput VoiceSession",
  emoji: "EmojiPicker",
  "import csv": "DataImport",
  permissions: "AccessList PermissionRules",
  "share dialog": "AccessList",
  cost: "UsageBudget",
  "token usage": "UsageBudget",
  divider: "Separator",
  accordion: "Accordion",
  faq: "Accordion",
  "expandable section": "Collapsible",
  hyperlink: "Link",
  "submit button": "Button",
  "icon button": "IconButton",
  "copy to clipboard": "CopyButton",
  "keyboard shortcut": "Kbd ShortcutList",
  "command menu": "CommandPalette",
  "infinite scroll": "VirtualList MessageFeed",
  "form validation": "Form ErrorSummary Field",
  "address form": "Form",
  "credit card form": "Form",
  "flex row": "Stack",
  box: "Stack Card",
};

const searches = Object.entries(everyday).map(([query, names]) => {
  const found = search(catalog, query, 5).map(({ name }) => name);
  return { query, found, place: found.findIndex((name) => names.split(" ").includes(name)) };
});

test("everyday searches find a component that fits in the first five", () => {
  expect(searches.filter(({ place }) => place < 0)).toEqual([]);
});

test("nearly every everyday search puts a component that fits first", () => {
  const first = searches.filter(({ place }) => place === 0).length;
  expect(first / searches.length).toBeGreaterThanOrEqual(0.95);
});

test.each([
  ["tool call", "ToolCall"],
  ["text", "Text"],
  ["Toggle", "Toggle"],
  ["datepicker", "DatePicker"],
  ["date picker", "DatePicker"],
  ["the dialog", "Dialog"],
  ["approve or deny", "ApprovalRequest"],
  ["workflow builder", "FlowCanvas"],
  ["key value pairs", "DescriptionList"],
  ["agent thinking", "Reasoning"],
  ["submit button", "Button"],
  ["search input", "TextField"],
  ["search box", "TextField"],
  ["ask the user a question", "Question"],
  ["flex row", "Stack"],
])("puts first for %s: %s", (query, name) => {
  expect(search(catalog, query)[0]?.name).toBe(name);
});

test("a component whose name is searched for always comes first", () => {
  for (const { id, spec } of catalog) {
    expect(search(catalog, spec.name, 1)[0]?.name).toBe(spec.name);
    expect(search(catalog, id.replaceAll("-", " "), 1)[0]?.name).toBe(spec.name);
  }
});

test("words match whole words, and filler words match nothing", () => {
  expect(search(catalog, "or this the a of")).toEqual([]);
  expect(search(catalog, "box", 209).map(({ name }) => name)).not.toContain("Combobox");
  expect(search(catalog, "approve or deny", 209).map(({ name }) => name)).not.toContain(
    "Accordion",
  );
});

test("words that no component mentions are named", () => {
  expect(unknownWords(catalog, "kubernetes helm chart")).toEqual(["kubernetes", "helm"]);
  expect(unknownWords(catalog, "the date picker or multiselect")).toEqual([]);
});

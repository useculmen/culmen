import { a2uiSurfaceFixture } from "@culmen/conformance/a2ui-fixtures";
import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import {
  changeActions,
  describeChanges,
  describeTextRefusal,
  pressTargets,
  shownState,
} from "@culmen/conformance/change";
import { cropperPicture } from "@culmen/conformance/image-cropper-fixture";
import { changeAs, type ChangeDetails } from "@culmen/core";
import { useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { A2uiSurface } from "./a2ui-surface/index.ts";
import { Accordion } from "./accordion/index.ts";
import { AlertDialog } from "./alert-dialog/index.ts";
import { Board } from "./board/board.tsx";
import { Autocomplete } from "./autocomplete/autocomplete.tsx";
import { Carousel } from "./carousel/index.ts";
import { CheckboxGroup } from "./checkbox-group/checkbox-group.tsx";
import { Calendar } from "./calendar/calendar.tsx";
import { Collapsible } from "./collapsible/index.ts";
import { ColorPicker } from "./color-picker/color-picker.tsx";
import { PhoneField } from "./phone-field/phone-field.tsx";
import { PeriodPicker } from "./period-picker/period-picker.tsx";
import { RepeatField } from "./repeat-field/repeat-field.tsx";
import { Combobox } from "./combobox/combobox.tsx";
import { createVoiceFixture } from "@culmen/conformance/voice-session-fixtures";
import type { Annotation, PlanReviewStatus } from "@culmen/core";
import { CommentLayer } from "./comment-layer/comment-layer.tsx";
import { Annotations } from "./annotations/annotations.tsx";
import { PlanReview } from "./plan-review/plan-review.tsx";
import { SegmentedControl } from "./segmented-control/segmented-control.tsx";
import { VoiceSession } from "./voice-session/voice-session.tsx";
import { DocumentEditor } from "./document-editor/document-editor.tsx";
import { LiveView } from "./live-view/live-view.tsx";
import { PromptEditor } from "./prompt-editor/prompt-editor.tsx";
import { Checkbox } from "./checkbox/checkbox.tsx";
import { DataGrid } from "./data-grid/data-grid.tsx";
import { DataTable } from "./data-table/data-table.tsx";
import type { DataTableProps } from "./data-table/types.ts";
import { DashboardGrid } from "./dashboard-grid/dashboard-grid.tsx";
import { Dialog } from "./dialog/index.ts";
import { Drawer } from "./drawer/index.ts";
import { ImageCropper } from "./image-cropper/image-cropper.tsx";
import { InlineEdit } from "./inline-edit/inline-edit.tsx";
import { FlowCanvas } from "./flow-canvas/flow-canvas.tsx";
import { Whiteboard } from "./whiteboard/whiteboard.tsx";
import { Gantt } from "./gantt/gantt.tsx";
import { Listbox } from "./listbox/listbox.tsx";
import { Menu } from "./menu/index.ts";
import { MessageVersions } from "./message-versions/message-versions.tsx";
import { NativeSelect } from "./native-select/native-select.tsx";
import { InputGroup } from "./input-group/input-group.tsx";
import { NavigationMenu } from "./navigation-menu/index.ts";
import { OtpField } from "./otp-field/otp-field.tsx";
import { PasswordField } from "./password-field/password-field.tsx";
import { QueryBuilder } from "./query-builder/query-builder.tsx";
import { PromptInput } from "./prompt-input/prompt-input.tsx";
import { RangeSlider } from "./range-slider/range-slider.tsx";
import { Rating } from "./rating/rating.tsx";
import { SignaturePad } from "./signature-pad/signature-pad.tsx";
import { Sidebar } from "./sidebar/index.ts";
import { Slider } from "./slider/slider.tsx";
import { NumberField } from "./number-field/number-field.tsx";
import { Popover } from "./popover/index.ts";
import { RadioGroup } from "./radio-group/radio-group.tsx";
import { MessageActions } from "./message-actions/message-actions.tsx";
import { Reactions } from "./reactions/reactions.tsx";
import { ResourceTimeline } from "./resource-timeline/resource-timeline.tsx";
import { RequestInbox } from "./request-inbox/request-inbox.tsx";
import { RunTimeline } from "./run-timeline/run-timeline.tsx";
import type { RunTimelineProps } from "./run-timeline/types.ts";
import { OrgChart } from "./org-chart/org-chart.tsx";
import type { OrgChartProps } from "./org-chart/types.ts";
import { RunTree } from "./run-tree/run-tree.tsx";
import type { RunTreeProps } from "./run-tree/types.ts";
import { Scheduler } from "./scheduler/scheduler.tsx";
import { Select } from "./select/select.tsx";
import { mount } from "./story-support/mount.tsx";
import { Switch } from "./switch/switch.tsx";
import { TerminalOutput } from "./terminal-output/terminal-output.tsx";
import { Tabs } from "./tabs/index.ts";
import { TagsInput } from "./tags-input/tags-input.tsx";
import { CodeField } from "./code-field/code-field.tsx";
import { TextArea } from "./text-area/text-area.tsx";
import { TextField } from "./text-field/text-field.tsx";
import { ToggleGroup } from "./toggle-group/toggle-group.tsx";
import { ArtifactPanel } from "./artifact-panel/artifact-panel.tsx";
import type { ArtifactPanelProps } from "./artifact-panel/types.ts";
import { DiffView } from "./diff-view/diff-view.tsx";
import { commentTarget, diffHunks } from "@culmen/core";
import { createMemoryRows } from "@culmen/core/engines/grid";
import { createMemoryPivot } from "@culmen/core/engines/pivot";
import type { StagedChange } from "@culmen/core/engines/operate";
import { mcpAppFixture, mcpAppProbe } from "@culmen/conformance/mcp-app-fixtures";
import { FilterBar } from "./filter-bar/filter-bar.tsx";
import { GenerativeMarkdown } from "./generative-markdown/index.ts";
import { Handoff } from "./handoff/handoff.tsx";
import { McpAppFrame } from "./mcp-app-frame/mcp-app-frame.tsx";
import { PivotTable } from "./pivot-table/pivot-table.tsx";
import { Tree } from "./tree/index.ts";
import { Toggle } from "./toggle/toggle.tsx";

type OnChange = (value: unknown, details: ChangeDetails) => void;

const view = (element: (onChange: OnChange) => ReactNode) => ({
  render: (onChange: OnChange, container: HTMLElement) => mount(element(onChange), container),
});

function Controlled<T>({
  start,
  onChange,
  children,
}: {
  start: T;
  onChange: OnChange;
  children: (value: T, change: (value: T, details: ChangeDetails) => void) => ReactNode;
}) {
  const [value, setValue] = useState(start);
  return children(value, (next, details) => {
    onChange(next, details);
    if (!details.canceled) setValue(next);
  });
}

const { type, toggle, pickNext, pickLast, pickLastRadio, arrowUp, pressLastButton } = changeActions;

const { value, checked, text } = shownState;

const people = ["Ada", "Alan", "Grace", "Edsger"].map((name) => ({ name }));
const roster = (props: Partial<DataTableProps<{ name: string }>>) => (
  <DataTable
    caption="People"
    data={people}
    columns={[{ key: "name", header: "Name", sortable: true }]}
    getRowId={(person) => person.name}
    defaultPageSize={2}
    {...props}
  />
);
const sortButton = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".culmen-data-table__sort")!;
const pressSort = (container: HTMLElement) => userEvent.click(sortButton(container));
const clearButton = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".culmen-data-table__bulk-clear")!;
const table = { source: "mouse", shown: text } as const;
const items = ["Viewer", "Editor", "Admin"];
const typed = { reason: "input-change", source: "keyboard", act: type, shown: value } as const;
const stepped = { ...typed, act: arrowUp } as const;
const lastTab = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>('[role="tab"]')].at(-1)!;
const pressed = {
  reason: "press",
  source: "mouse",
  act: toggle,
  shown: checked,
  press: pressTargets.input,
} as const;
const picked = {
  reason: "item-press",
  source: "keyboard",
  act: pickNext,
  shown: (container: HTMLElement) => container.querySelector('[role="combobox"]')!.textContent,
} as const;

const triggered = {
  reason: "trigger-press",
  source: "mouse",
  act: pressLastButton,
  press: pressTargets.button,
} as const;
const expanded = (container: HTMLElement) =>
  container.querySelector("[aria-expanded]")!.getAttribute("aria-expanded");
const popupShown = () => document.querySelector('[role="dialog"], [role="alertdialog"]') !== null;
const lastPressed = (container: HTMLElement) =>
  pressTargets.button(container).getAttribute("aria-pressed");

const reactionIn = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".culmen-reactions__reaction")!;

const treeItem = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".culmen-tree__label")!;
const timelineRow = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".culmen-run-timeline__title")!;
const runTimeline = (props: Partial<RunTimelineProps>) => (
  <RunTimeline
    items={[
      {
        id: "lead",
        title: "Prepare the release",
        status: "done",
        start: 0,
        spans: [{ status: "running", start: 0, end: 60_000 }],
        children: [{ id: "tests", title: "Run the tests", status: "done", start: 0, spans: [] }],
      },
    ]}
    defaultTime={30_000}
    {...props}
  />
);

const orgCard = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".culmen-org-chart__name")!;
const orgChart = (props: Partial<OrgChartProps>) => (
  <OrgChart
    people={[
      { id: "ada", name: "Ada" },
      { id: "ben", name: "Ben", managerId: "ada" },
    ]}
    {...props}
  />
);
const runRow = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".culmen-run-tree__run")!;
const runTree = (props: Partial<RunTreeProps>) => (
  <RunTree
    items={[
      {
        id: "lead",
        title: "Prepare the release",
        status: "running",
        children: [{ id: "tests", title: "Run the tests", status: "done" }],
      },
    ]}
    {...props}
  />
);
const artifactPanel = (props: Partial<ArtifactPanelProps>) => (
  <ArtifactPanel
    items={[
      {
        id: "a",
        title: "Notes",
        kind: "document",
        versions: [{ version: 1 }, { version: 2 }, { version: 3 }],
        views: [
          { value: "preview", label: "Preview" },
          { value: "code", label: "Code" },
          { value: "changes", label: "Changes" },
        ],
      },
    ]}
    {...props}
  >
    {(now) => `${now.version} ${now.view}`}
  </ArtifactPanel>
);
const panelPart = (selector: string) => (container: HTMLElement) =>
  container.querySelector<HTMLElement>(selector)!;
const previousVersion = panelPart(".culmen-artifact-panel__step");
const lastView = panelPart('[role="tab"]:last-of-type');
const closePanel = panelPart(".culmen-artifact-panel__close");
const twoLines = "@@ -9 +9 @@\n-one\n+two";
const stagedLine: StagedChange = {
  id: "change-1",
  target: "a.txt",
  key: diffHunks(twoLines)[0]!.key,
  label: "Count further",
  before: "one",
  after: "two",
  by: { kind: "agent", id: "a1" },
  at: 0,
  status: "open",
  applied: false,
  covered: false,
  saving: false,
};
const answerButton = (container: HTMLElement, answer: "keep" | "undo") =>
  container.querySelector<HTMLElement>(`.culmen-diff-view__${answer}`)!;

const AnswerableDiff = ({
  change,
}: {
  change: (ids: readonly string[], details: ChangeDetails) => void;
}) => {
  const [status, setStatus] = useState<StagedChange["status"]>("open");
  const settle =
    (next: StagedChange["status"]) => (ids: readonly string[], details: ChangeDetails) => {
      change(ids, details);
      if (!details.canceled) setStatus(next);
    };
  return (
    <DiffView
      patch={twoLines}
      changes={[{ ...stagedLine, status }]}
      onKeep={settle("kept")}
      onUndo={settle("undone")}
    />
  );
};

const AgentForm = ({
  component,
  start,
  onChange,
}: {
  component: string;
  start: A2uiValue;
  onChange: OnChange;
}) => (
  <Controlled<A2uiValue> start={start} onChange={onChange}>
    {(given, change) => (
      <A2uiSurface
        surface={{
          ...a2uiSurfaceFixture,
          data: { value: given },
          components: {
            root: { id: "root", component, label: "Name", value: { "@path": "/value" } },
          },
        }}
        onDataChange={(_path, next, details) => change(next, details)}
      />
    )}
  </Controlled>
);

const handoffDecline = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(".culmen-handoff__decline")!;

const pinButton = panelPart(".culmen-comment-layer__pin");
const quoteButton = panelPart(".culmen-annotations__quote");
const settleButton = panelPart(".culmen-annotations__settle");
const planChoice = (container: HTMLElement, index: number) =>
  container.querySelectorAll<HTMLElement>(".culmen-plan-review__choice")[index]!;
const comment: Annotation = { id: "a", author: "Maya", body: "Why?", start: 0, end: 3 };

const liveControl = panelPart(".culmen-live-view__control");

describeChanges([
  {
    name: "MessageActions",
    reason: "trigger-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: (container) => container.querySelector("button:last-of-type")!.ariaPressed,
    ...view((change) => <MessageActions aria-label="Answer" onRatingChange={change} />),
  },
  {
    name: "McpAppFrame",
    reason: "app-request",
    source: "programmatic",
    act: async (container) => {
      await expect
        .poll(() => container.firstElementChild!.getAttribute("data-state"))
        .toBe("ready");
      container
        .querySelector("iframe")!
        .contentWindow!.postMessage({ jsonrpc: "2.0", method: "leave" }, "*");
    },
    shown: (container) => container.querySelector("iframe") !== null,
    ...view((change) => (
      <McpAppFrame
        label="Forecast"
        host={mcpAppFixture.host}
        html={mcpAppProbe(`heard.leave = () => notify("ui/notifications/request-teardown");
heard["ui/resource-teardown"] = (_, { id }) => send({ id, result: {} });
start();`)}
        onOpenChange={change}
      />
    )),
  },
  {
    name: "Handoff status",
    reason: "decline-press",
    source: "mouse",
    act: (container) => userEvent.click(handoffDecline(container)),
    press: handoffDecline,
    shown: text,
    ...view((change) => <Handoff title="Sign in" from="Order agent" onStatusChange={change} />),
  },
  {
    name: "DiffView fold",
    reason: "trigger-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: text,
    ...view((change) => (
      <DiffView
        patch={twoLines}
        newText={`${"same\n".repeat(8)}two\n`}
        onOpenFoldsChange={change}
      />
    )),
  },
  ...(["keep", "undo"] as const).map((answer) => ({
    name: `DiffView ${answer}`,
    reason: `${answer}-press`,
    source: "mouse" as const,
    act: (container: HTMLElement) => userEvent.click(answerButton(container, answer)),
    press: (container: HTMLElement) => answerButton(container, answer),
    shown: text,
    ...view((change) => <AnswerableDiff change={change} />),
  })),
  {
    name: "ArtifactPanel version",
    reason: "previous-press",
    source: "mouse",
    act: (container) => userEvent.click(previousVersion(container)),
    press: previousVersion,
    shown: text,
    ...view((change) => artifactPanel({ onVersionChange: change })),
  },
  {
    name: "ArtifactPanel view",
    reason: "item-press",
    source: "mouse",
    act: (container) => userEvent.click(lastView(container)),
    press: lastView,
    shown: text,
    ...view((change) => artifactPanel({ onViewChange: change })),
  },
  {
    name: "ArtifactPanel open",
    reason: "close-press",
    source: "mouse",
    act: (container) => userEvent.click(closePanel(container)),
    press: closePanel,
    shown: text,
    ...view((change) => artifactPanel({ onOpenChange: change })),
  },
  {
    name: "A2uiSurface text field",
    ...typed,
    ...view((change) => <AgentForm component="TextField" start="Ada" onChange={change} />),
  },
  {
    name: "A2uiSurface checkbox",
    ...pressed,
    ...view((change) => <AgentForm component="CheckBox" start onChange={change} />),
  },
  {
    name: "GenerativeMarkdown field",
    ...typed,
    act: async (container) => {
      await expect.poll(() => container.querySelector("input")).not.toBeNull();
      await type(container);
    },
    shown: (container) => container.querySelector("input")?.value ?? "",
    ...view((change) => (
      <GenerativeMarkdown onDataChange={change}>
        {`<TextField label="Name" value={{"@path": "/name"}} />`}
      </GenerativeMarkdown>
    )),
  },
  {
    name: "TerminalOutput",
    ...triggered,
    shown: (container) => container.querySelector("code")!.textContent,
    ...view((change) => (
      <TerminalOutput output={"a\nb\nc"} foldAfter={1} onExpandedChange={change} />
    )),
  },
  {
    name: "RequestInbox",
    reason: "item-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: (container) =>
      [...container.querySelectorAll("button")].map((row) => row.getAttribute("aria-current")),
    ...view((change) => (
      <RequestInbox
        items={["Viewer", "Editor"].map((title) => ({ id: title, title, kind: "approval" }))}
        defaultValue="Viewer"
        onValueChange={change}
      />
    )),
  },
  {
    name: "TextField",
    ...typed,
    ...view((change) => <TextField label="Name" defaultValue="Ada" onValueChange={change} />),
  },
  {
    name: "Grouped TextField",
    ...typed,
    act: async (container) => {
      await import("@culmen/core/text-groups");
      await type(container);
    },
    ...view((change) => (
      <TextField label="Name" groups={4} defaultValue="Ada" onValueChange={change} />
    )),
  },
  {
    name: "Controlled TextField",
    ...typed,
    ...view((change) => (
      <Controlled start="Ada" onChange={change}>
        {(name, setName) => <TextField label="Name" value={name} onValueChange={setName} />}
      </Controlled>
    )),
  },
  {
    name: "PromptInput",
    ...typed,
    ...view((change) => (
      <PromptInput aria-label="Prompt" defaultValue="Ada" onValueChange={change} />
    )),
  },
  {
    name: "Carousel",
    reason: "next-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: (container) =>
      container.querySelector("[role=tab]:last-child")!.getAttribute("aria-selected"),
    ...view((change) => (
      <Carousel.Root aria-label="Places" onPageChange={change}>
        <Carousel.Viewport>
          <Carousel.Content>
            <Carousel.Item style={{ inlineSize: "100%" }}>Coast</Carousel.Item>
            <Carousel.Item style={{ inlineSize: "100%" }}>Forest</Carousel.Item>
          </Carousel.Content>
        </Carousel.Viewport>
        <Carousel.Indicators aria-label="Choose a place">
          <Carousel.Indicator aria-label="Coast">1</Carousel.Indicator>
          <Carousel.Indicator aria-label="Forest">2</Carousel.Indicator>
        </Carousel.Indicators>
        <Carousel.Next />
      </Carousel.Root>
    )),
  },
  {
    name: "VoiceSession",
    reason: "trigger-press",
    source: "mouse",
    act: async (container) => {
      const root = container.querySelector<HTMLElement>(".culmen-voice-session")!;
      if (root.dataset["status"] === "idle") await userEvent.click(pressTargets.button(container));
      await expect.poll(() => root.dataset["status"]).toBe("running");
      await pressLastButton(container);
    },
    shown: (container) =>
      container.querySelector('[aria-label="Captions"][aria-pressed="false"]') === null,
    ...view((change) => {
      const { props, openMicrophone } = createVoiceFixture();
      vi.spyOn(navigator.mediaDevices, "getUserMedia").mockImplementation(openMicrophone);
      return <VoiceSession {...props} onCaptionsChange={change} />;
    }),
  },
  {
    name: "CommentLayer",
    reason: "item-press",
    source: "mouse",
    act: (container) => userEvent.click(pinButton(container)),
    press: pinButton,
    shown: (container) => pinButton(container).getAttribute("aria-pressed"),
    ...view((change) => (
      <CommentLayer
        threads={[{ id: "a", target: "late", comments: [{ author: "Maya" }] }]}
        onCurrentChange={change}
      >
        <p {...commentTarget("late", "Late figure")}>Late: $5,400</p>
      </CommentLayer>
    )),
  },
  {
    name: "Annotations",
    reason: "item-press",
    source: "mouse",
    act: (container) => userEvent.click(quoteButton(container)),
    press: quoteButton,
    shown: (container) => quoteButton(container).getAttribute("aria-current"),
    ...view((change) => (
      <Annotations items={[comment]} onCurrentChange={change}>
        One two
      </Annotations>
    )),
  },
  {
    name: "Annotations comment",
    reason: "add-press",
    source: "keyboard",
    act: async (container) => {
      if (!container.querySelector("textarea")) await pressTargets.button(container).click();
      container.querySelector("textarea")!.focus();
      await userEvent.keyboard("{Control>}a{/Control}Hi{Control>}{Enter}{/Control}");
    },
    shown: (container) => container.querySelectorAll("li").length,
    ...view((change) => (
      <Controlled<readonly Annotation[]> start={[]} onChange={change}>
        {(comments, setComments) => (
          <Annotations
            items={comments}
            onAdd={(added, details) => setComments([{ ...comment, ...added }], details)}
          >
            One two
          </Annotations>
        )}
      </Controlled>
    )),
  },
  ...(["resolve", "reopen"] as const).map((answer) => ({
    name: `Annotations ${answer}`,
    reason: `${answer}-press`,
    source: "mouse" as const,
    act: async (container: HTMLElement) => {
      for (const fold of container.querySelectorAll("details")) fold.open = true;
      await userEvent.click(settleButton(container));
    },
    press: settleButton,
    shown: (container: HTMLElement) => settleButton(container).textContent,
    ...view((change) => (
      <Controlled start={answer === "reopen"} onChange={change}>
        {(resolved, setResolved) => (
          <Annotations
            items={[{ ...comment, resolved }]}
            onResolve={(_, details) => setResolved(true, details)}
            onReopen={(_, details) => setResolved(false, details)}
          >
            One two
          </Annotations>
        )}
      </Controlled>
    )),
  })),
  ...(["approve", "revise", "deny"] as const).map((decision, index) => ({
    name: `PlanReview ${decision}`,
    reason: `${decision}-press`,
    source: "mouse" as const,
    act: (container: HTMLElement) => userEvent.click(planChoice(container, index)),
    press: (container: HTMLElement) => planChoice(container, index),
    shown: (container: HTMLElement) =>
      container.querySelector(".culmen-plan-review")!.getAttribute("data-status"),
    ...view((change) => (
      <Controlled<PlanReviewStatus> start="open" onChange={change}>
        {(status, setStatus) => (
          <PlanReview
            title="Plan"
            versions={[{ version: 1, steps: [{ id: "a", label: "Look" }] }]}
            comments={[comment]}
            status={status}
            onAnswer={(_, details) => setStatus("answered", details)}
          />
        )}
      </Controlled>
    )),
  })),
  {
    name: "PlanReview version",
    ...triggered,
    shown: (container) => container.querySelector(".culmen-plan-review__version")!.textContent,
    ...view((change) => (
      <PlanReview
        title="Plan"
        versions={[
          { version: 1, steps: [] },
          { version: 2, steps: [] },
        ]}
        defaultShown={1}
        onShownChange={change}
      />
    )),
  },
  {
    name: "SegmentedControl",
    ...pressed,
    reason: "item-press",
    act: pickLastRadio,
    ...view((change) => (
      <SegmentedControl label="View" items={items} defaultValue="Viewer" onValueChange={change} />
    )),
  },
  {
    name: "LiveView control",
    reason: "take-over-press",
    source: "mouse",
    act: (container) => userEvent.click(liveControl(container)),
    press: liveControl,
    shown: text,
    ...view((change) => <LiveView title="Browser" onControlChange={change} />),
  },
  {
    name: "DocumentEditor",
    ...typed,
    act: async (container: HTMLElement) => {
      const field = () => container.querySelector<HTMLElement>("[contenteditable]");
      await expect.poll(field).not.toBeNull();
      await userEvent.type(field()!, "1");
    },
    shown: (container: HTMLElement) =>
      container.querySelector(".culmen-document-editor__field")!.textContent,
    ...view((change) => (
      <DocumentEditor aria-label="Notes" defaultValue="Ada" onValueChange={change} />
    )),
  },
  {
    name: "PromptEditor",
    ...typed,
    shown: text,
    ...view((change) => (
      <PromptEditor
        aria-label="Prompt"
        submitLabel="Send"
        defaultValue={["Ada"]}
        onValueChange={change}
      />
    )),
  },
  {
    name: "PromptEditor tools",
    reason: "item-press",
    source: "mouse",
    act: (container: HTMLElement) =>
      userEvent.click(container.querySelector(".culmen-prompt-editor__tool")!),
    shown: (container: HTMLElement) =>
      container.querySelector(".culmen-prompt-editor__tool") !== null,
    ...view((change) => (
      <PromptEditor
        aria-label="Prompt"
        submitLabel="Send"
        tools={[{ id: "web", label: "Web search" }]}
        defaultActiveTools={["web"]}
        onActiveToolsChange={change}
      />
    )),
  },
  {
    name: "Checkbox",
    ...pressed,
    ...view((change) => <Checkbox onCheckedChange={change}>Agree</Checkbox>),
  },
  {
    name: "Controlled Checkbox",
    ...pressed,
    ...view((change) => (
      <Controlled start={false} onChange={change}>
        {(agreed, setAgreed) => (
          <Checkbox checked={agreed} onCheckedChange={setAgreed}>
            Agree
          </Checkbox>
        )}
      </Controlled>
    )),
  },
  {
    name: "Scheduler",
    reason: "move-key",
    source: "keyboard",
    act: async (container) => {
      container.querySelector<HTMLElement>(".culmen-scheduler__event")!.focus();
      await userEvent.keyboard(" {ArrowDown} ");
    },
    shown: (container) =>
      container.querySelector(".culmen-scheduler__event")!.getAttribute("aria-label"),
    ...view((change) => (
      <Scheduler
        defaultDate="2027-03-22"
        now="2027-03-22T10:00"
        defaultEvents={[
          { id: "call", title: "Call", start: "2027-03-22T09:00", end: "2027-03-22T10:00" },
        ]}
        onEventsChange={change}
      />
    )),
  },
  {
    name: "Select",
    ...picked,
    ...view((change) => (
      <Select label="Role" items={items} defaultValue="Viewer" onValueChange={change} />
    )),
  },
  {
    name: "Sidebar",
    reason: "trigger-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: (container) => container.querySelector("button")!.getAttribute("aria-expanded"),
    ...view((change) => (
      <Sidebar.Provider onOpenChange={change}>
        <Sidebar.Trigger />
      </Sidebar.Provider>
    )),
  },
  {
    name: "Dialog",
    ...triggered,
    shown: (container) => container.querySelector(".culmen-dialog") !== null,
    ...view((change) => (
      <Dialog.Root onOpenChange={change}>
        <Dialog.Trigger>Open</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>Share</Dialog.Title>
        </Dialog.Content>
      </Dialog.Root>
    )),
  },
  {
    ...triggered,
    shown: popupShown,
    name: "AlertDialog",
    ...view((change) => (
      <AlertDialog.Root onOpenChange={change}>
        <AlertDialog.Trigger>Open</AlertDialog.Trigger>
        <AlertDialog.Content>
          <AlertDialog.Title>Delete?</AlertDialog.Title>
        </AlertDialog.Content>
      </AlertDialog.Root>
    )),
  },
  {
    ...triggered,
    shown: popupShown,
    name: "Drawer",
    ...view((change) => (
      <Drawer.Root onOpenChange={change}>
        <Drawer.Trigger>Open</Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Title>Filters</Drawer.Title>
        </Drawer.Content>
      </Drawer.Root>
    )),
  },
  {
    ...triggered,
    shown: expanded,
    name: "Popover",
    ...view((change) => (
      <Popover.Root onOpenChange={change}>
        <Popover.Trigger>Open</Popover.Trigger>
        <Popover.Content>
          <Popover.Title>Share</Popover.Title>
        </Popover.Content>
      </Popover.Root>
    )),
  },
  {
    ...triggered,
    shown: expanded,
    name: "Collapsible",
    ...view((change) => (
      <Collapsible.Root onOpenChange={change}>
        <Collapsible.Trigger>More</Collapsible.Trigger>
        <Collapsible.Panel>Details</Collapsible.Panel>
      </Collapsible.Root>
    )),
  },
  {
    ...triggered,
    shown: expanded,
    name: "Controlled Collapsible",
    ...view((change) => (
      <Controlled start={false} onChange={change}>
        {(open, onOpenChange) => (
          <Collapsible.Root open={open} onOpenChange={onOpenChange}>
            <Collapsible.Trigger>More</Collapsible.Trigger>
            <Collapsible.Panel>Details</Collapsible.Panel>
          </Collapsible.Root>
        )}
      </Controlled>
    )),
  },
  {
    ...triggered,
    shown: expanded,
    name: "Accordion",
    ...view((change) => (
      <Accordion
        items={[{ value: "a", label: "Billing", content: "Invoices" }]}
        onValueChange={change}
      />
    )),
  },
  {
    name: "Listbox",
    reason: "item-press",
    source: "mouse",
    act: (container) =>
      userEvent.click([...container.querySelectorAll<HTMLElement>('[role="option"]')].at(-1)!),
    shown: (container) => container.querySelector('[aria-selected="true"]')?.textContent,
    ...view((change) => (
      <Listbox label="Role" items={items} defaultValue="Viewer" onValueChange={change} />
    )),
  },
  {
    ...triggered,
    shown: expanded,
    name: "Menu",
    ...view((change) => (
      <Menu.Root onOpenChange={change}>
        <Menu.Trigger>Open</Menu.Trigger>
        <Menu.Content>
          <Menu.Item value="edit">Edit</Menu.Item>
        </Menu.Content>
      </Menu.Root>
    )),
  },
  {
    name: "TagsInput",
    reason: "remove-press",
    source: "mouse",
    act: pressLastButton,
    shown: text,
    press: pressTargets.button,
    ...view((change) => <TagsInput label="Tags" defaultValue={["css"]} onValueChange={change} />),
  },
  {
    name: "CodeField",
    ...typed,
    ...view((change) => <CodeField label="Query" defaultValue="Ada" onValueChange={change} />),
  },
  {
    name: "TextArea",
    ...typed,
    ...view((change) => <TextArea label="Notes" defaultValue="Ada" onValueChange={change} />),
  },
  {
    name: "Switch",
    ...pressed,
    ...view((change) => <Switch onCheckedChange={change}>Alerts</Switch>),
  },
  {
    name: "CheckboxGroup",
    ...pressed,
    ...view((change) => <CheckboxGroup label="Role" items={["Viewer"]} onValueChange={change} />),
  },
  {
    name: "QueryBuilder",
    reason: "rule-add",
    source: "mouse",
    act: async (container) =>
      userEvent.click(container.querySelector<HTMLElement>(".culmen-query-builder__add")!),
    press: (container) => container.querySelector(".culmen-query-builder__add")!,
    shown: (container) => container.querySelectorAll(".culmen-query-builder__rule").length,
    ...view((change) => (
      <QueryBuilder fields={[{ key: "name", label: "Name" }]} onValueChange={change} />
    )),
  },
  {
    name: "RadioGroup",
    ...pressed,
    reason: "item-press",
    act: pickLastRadio,
    ...view((change) => (
      <RadioGroup label="Role" items={items} defaultValue="Viewer" onValueChange={change} />
    )),
  },
  {
    name: "Empty controlled RadioGroup",
    ...pressed,
    reason: "item-press",
    act: pickLastRadio,
    ...view((change) => (
      <Controlled<string | null> start={null} onChange={change}>
        {(role, setRole) => (
          <RadioGroup label="Role" items={items} value={role} onValueChange={setRole} />
        )}
      </Controlled>
    )),
  },
  {
    ...triggered,
    shown: expanded,
    name: "NavigationMenu",
    source: "keyboard",
    act: async (container) => {
      pressTargets.button(container).focus();
      await userEvent.keyboard("{Enter}");
    },
    ...view((change) => (
      <NavigationMenu.Root aria-label="Main" onValueChange={change}>
        <NavigationMenu.List>
          <NavigationMenu.Item value="a">
            <NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
            <NavigationMenu.Content>Icons</NavigationMenu.Content>
          </NavigationMenu.Item>
        </NavigationMenu.List>
      </NavigationMenu.Root>
    )),
  },
  {
    name: "NativeSelect",
    reason: "item-press",
    source: "keyboard",
    act: pickLast,
    shown: value,
    ...view((change) => (
      <NativeSelect label="Role" items={items} defaultValue="Viewer" onValueChange={change} />
    )),
  },
  {
    name: "PasswordField",
    ...typed,
    ...view((change) => (
      <PasswordField label="Password" defaultValue="Ada" onValueChange={change} />
    )),
  },
  {
    name: "PasswordField visibility",
    reason: "toggle-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: (container) => container.querySelector("input")!.type,
    ...view((change) => <PasswordField label="Password" onVisibleChange={change} />),
  },
  {
    name: "Gantt",
    reason: "move-key",
    source: "keyboard",
    act: async (container) => {
      container.querySelector<HTMLElement>("[role=gridcell][data-column=timeline]")!.focus();
      await userEvent.keyboard(" {ArrowRight} ");
    },
    shown: (container) =>
      container.querySelector("[role=gridcell][data-column=dates]")!.textContent,
    ...view((change) => (
      <Gantt
        now="2027-03-22"
        defaultTasks={[{ id: "copy", label: "Copy", start: "2027-03-22", end: "2027-03-23" }]}
        onTasksChange={change}
      />
    )),
  },
  {
    name: "Whiteboard",
    reason: "move-key",
    source: "keyboard",
    act: async (container) => {
      container.querySelector<HTMLElement>("[data-object]")!.focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
    },
    shown: (container) => container.querySelector<HTMLElement>("[data-object]")!.style.transform,
    ...view((change) => (
      <Whiteboard
        defaultBoard={{
          version: 1,
          objects: [{ id: "idea", kind: "note", order: "a0", x: 0, y: 0, width: 96, height: 96 }],
        }}
        onBoardChange={change}
      />
    )),
  },
  {
    name: "FlowCanvas",
    reason: "move-key",
    source: "keyboard",
    act: async (container) => {
      container.querySelector<HTMLElement>(".culmen-flow-canvas__handle")!.focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
    },
    shown: (container) => container.querySelector<HTMLElement>("[data-node]")!.style.transform,
    ...view((change) => (
      <FlowCanvas
        kinds={[{ id: "mail", label: "Send an email" }]}
        defaultFlow={{
          nodes: [{ id: "reply", kind: "mail", label: "Send a reply", x: 0, y: 0 }],
          links: [],
        }}
        onFlowChange={change}
      />
    )),
  },
  {
    name: "DashboardGrid",
    reason: "resize-key",
    source: "keyboard",
    act: async (container) => {
      container.querySelector<HTMLElement>(".culmen-dashboard-grid__menu")!.focus();
      await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}");
    },
    shown: (container) =>
      container
        .querySelector<HTMLElement>("[data-tile]")!
        .style.getPropertyValue("--culmen-dashboard-grid-height"),
    ...view((change) => (
      <DashboardGrid
        defaultTiles={[{ id: "sales", label: "Sales", x: 0, y: 0, width: 4, height: 2 }]}
        onTilesChange={change}
      />
    )),
  },
  {
    name: "ImageCropper",
    reason: "zoom-input",
    source: "keyboard",
    act: async (container) => {
      await expect.poll(() => container.querySelector("[data-loading]")).toBeNull();
      container.querySelector("input")!.focus();
      await userEvent.keyboard("{End}");
    },
    shown: (container) => container.querySelector("input")!.value,
    ...view((change) => (
      <ImageCropper
        label="Photo"
        src={cropperPicture}
        alt="Mountains"
        defaultCrop={{ x: 0, y: 0, width: 600, height: 400 }}
        onCropChange={change}
      />
    )),
  },
  {
    name: "InlineEdit",
    reason: "enter-key",
    source: "keyboard",
    act: async (container) => {
      await userEvent.click(container.querySelector("button")!);
      await userEvent.keyboard("Atlas{Enter}");
    },
    shown: text,
    ...view((change) => (
      <InlineEdit label="project name" defaultValue="Apollo" onValueChange={change} />
    )),
  },
  {
    name: "InlineEdit opening",
    reason: "trigger-press",
    source: "mouse",
    act: (container) => userEvent.click(container.querySelector("button")!),
    shown: (container) => container.querySelector("input") !== null,
    press: pressTargets.button,
    ...view((change) => (
      <InlineEdit label="project name" defaultValue="Apollo" onEditingChange={change} />
    )),
  },
  {
    name: "InputGroup",
    ...typed,
    ...view((change) => <InputGroup label="Site" defaultValue="ada" onValueChange={change} />),
  },
  {
    name: "OtpField",
    ...typed,
    ...view((change) => <OtpField label="Code" defaultValue="1" onValueChange={change} />),
  },
  {
    name: "SignaturePad",
    reason: "input-change",
    source: "keyboard",
    act: async (container) => {
      container.querySelector<HTMLInputElement>(".culmen-signature-pad__text")!.focus();
      await userEvent.keyboard("{End}!");
    },
    shown: value,
    ...view((change) => (
      <SignaturePad
        label="Signature"
        defaultValue={{ type: "typed", text: "Ada" }}
        onValueChange={change}
      />
    )),
  },
  {
    name: "Slider",
    ...stepped,
    ...view((change) => <Slider label="Volume" defaultValue={20} onValueChange={change} />),
  },
  {
    name: "RangeSlider",
    ...stepped,
    ...view((change) => (
      <RangeSlider label="Price" defaultValue={[20, 80]} onValueChange={change} />
    )),
  },
  {
    name: "Autocomplete",
    ...typed,
    ...view((change) => (
      <Autocomplete label="Role" items={items} defaultValue="View" onValueChange={change} />
    )),
  },
  {
    name: "ColorPicker",
    reason: "input-commit",
    source: "keyboard",
    act: async (container) => {
      await userEvent.clear(container.querySelector("input")!);
      await userEvent.keyboard("red{Enter}");
    },
    shown: value,
    ...view((change) => (
      <ColorPicker label="Color" defaultValue="#0ea5e9" onValueChange={change} />
    )),
  },
  {
    name: "RepeatField",
    reason: "item-press",
    source: "keyboard",
    act: pickLast,
    shown: value,
    ...view((change) => (
      <RepeatField label="Repeats" defaultValue="FREQ=DAILY" onValueChange={change} />
    )),
  },
  {
    name: "PhoneField",
    ...typed,
    act: async (container) => {
      await userEvent.click(container.querySelector("input")!);
      await expect.poll(() => container.querySelector("button")!.textContent).toBe("+1");
      await userEvent.keyboard("4");
    },
    ...view((change) => (
      <PhoneField
        label="Phone"
        defaultCountry="US"
        numbers={() => import("libphonenumber-js/min")}
        onValueChange={change}
      />
    )),
  },
  {
    name: "PeriodPicker",
    reason: "input-commit",
    source: "keyboard",
    act: async (container) => {
      await userEvent.clear(container.querySelector("input")!);
      await userEvent.keyboard("2026-12{Enter}");
    },
    shown: value,
    ...view((change) => (
      <PeriodPicker label="Month" defaultValue="2026-08" onValueChange={change} />
    )),
  },
  {
    name: "Combobox",
    reason: "item-press",
    source: "keyboard",
    act: pickNext,
    shown: value,
    ...view((change) => (
      <Combobox label="Role" items={items} defaultValue="Viewer" onValueChange={change} />
    )),
  },
  {
    name: "Board",
    reason: "move-key",
    source: "keyboard",
    act: async (container) => {
      container.querySelector<HTMLElement>(".culmen-board__handle")!.focus();
      await userEvent.keyboard(" {ArrowRight} ");
    },
    shown: (container) =>
      [...container.querySelectorAll("section")].map((column) => column.textContent),
    ...view((change) => (
      <Board
        columns={[
          { id: "todo", label: "To do" },
          { id: "done", label: "Done" },
        ]}
        defaultCards={[{ id: "copy", label: "Write the email", column: "todo" }]}
        onCardsChange={change}
      />
    )),
  },
  {
    ...triggered,
    name: "Calendar month",
    reason: "next-press",
    act: (container) =>
      userEvent.click(container.querySelector<HTMLElement>(".culmen-calendar__next")!),
    press: (container) => container.querySelector<HTMLElement>(".culmen-calendar__next")!,
    shown: (container) => container.querySelector(".culmen-calendar__heading")!.textContent,
    ...view((change) => <Calendar defaultMonth="2026-03" onMonthChange={change} />),
  },
  {
    name: "NumberField",
    ...typed,
    reason: "step-key",
    act: arrowUp,
    ...view((change) => <NumberField label="Seats" defaultValue={2} onValueChange={change} />),
  },
  {
    name: "NumberField button",
    reason: "increment-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: value,
    ...view((change) => <NumberField label="Seats" defaultValue={2} onValueChange={change} />),
  },
  {
    ...triggered,
    name: "Tabs",
    reason: "item-press",
    act: (container) => userEvent.click(lastTab(container)),
    press: lastTab,
    shown: (container) => lastTab(container).ariaSelected,
    ...view((change) => (
      <Tabs.Root defaultValue="a" onValueChange={change}>
        <Tabs.List aria-label="Views">
          <Tabs.Tab value="a">List</Tabs.Tab>
          <Tabs.Tab value="b">Board</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">List</Tabs.Panel>
        <Tabs.Panel value="b">Board</Tabs.Panel>
      </Tabs.Root>
    )),
  },
  {
    name: "FilterBar",
    reason: "clear-press",
    source: "mouse",
    act: pressLastButton,
    press: pressTargets.button,
    shown: text,
    ...view((change) => (
      <FilterBar
        fields={[{ key: "role", label: "Role", options: items }]}
        defaultFilters={[{ key: "role", operator: "is", values: ["Viewer"] }]}
        onFiltersChange={change}
      />
    )),
  },
  {
    name: "PivotTable",
    reason: "field-remove",
    source: "keyboard",
    shown: text,
    act: async (container) => {
      container.querySelector<HTMLElement>(".culmen-pivot-table__field")!.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => document.querySelector('[role="menu"][data-open]')).not.toBe(null);
      await userEvent.keyboard("{End}{Enter}");
    },
    ...view((change) => (
      <PivotTable
        aria-label="People"
        fields={[{ key: "name", label: "Name" }]}
        source={createMemoryPivot({ rows: people })}
        defaultLayout={{
          rows: ["name"],
          columns: [],
          measures: [{ key: "name", summary: "count" }],
        }}
        onLayoutChange={change}
      />
    )),
  },
  {
    name: "DataGrid",
    reason: "cell-edit",
    source: "keyboard",
    shown: text,
    act: async (container) => {
      container.querySelector<HTMLElement>('[role="gridcell"]')!.focus();
      await userEvent.keyboard("Lin{Enter}");
    },
    ...view((change) => (
      <DataGrid
        aria-label="People"
        columns={[{ key: "name", header: "Name", editable: true }]}
        source={createMemoryRows({ rows: people, getRowId: ({ name }) => name })}
        onCellsChange={change}
      />
    )),
  },
  {
    ...table,
    name: "DataTable sort",
    reason: "sort-press",
    act: pressSort,
    press: sortButton,
    shown: (container) => container.querySelector("th")!.ariaSort,
    ...view((change) => roster({ onSortChange: change })),
  },
  {
    ...table,
    name: "DataTable row",
    reason: "row-press",
    act: pickLastRadio,
    press: pressTargets.input,
    shown: checked,
    ...view((change) => roster({ selectable: true, onSelectionChange: change })),
  },
  {
    ...table,
    name: "DataTable select all",
    reason: "select-all-press",
    act: toggle,
    press: (container) => container.querySelector("input")!,
    shown: checked,
    ...view((change) => roster({ selectable: true, onSelectionChange: change })),
  },
  {
    ...table,
    name: "DataTable clear selection",
    reason: "clear-press",
    act: (container) => userEvent.click(clearButton(container)),
    press: clearButton,
    shown: checked,
    ...view((change) =>
      roster({
        selectable: true,
        defaultSelection: ["Ada"],
        bulkActions: () => <span>Actions</span>,
        onSelectionChange: change,
      }),
    ),
  },
  {
    ...table,
    name: "DataTable page",
    reason: "next-press",
    act: pressLastButton,
    press: pressTargets.button,
    ...view((change) => roster({ onPageChange: change })),
  },
  {
    ...table,
    name: "DataTable page size",
    reason: "item-press",
    source: "keyboard",
    act: pickLast,
    ...view((change) => roster({ pageSizes: [2, 4], onPageSizeChange: change })),
  },
  {
    name: "Tree",
    reason: "item-press",
    source: "mouse",
    act: (container) => userEvent.click(treeItem(container)),
    press: treeItem,
    shown: (container) => container.querySelector('[role="treeitem"]')!.ariaSelected,
    ...view((change) => (
      <Tree.Root
        aria-label="Files"
        items={[{ value: "a", label: "a.ts" }]}
        onValueChange={change}
      />
    )),
  },
  {
    name: "ResourceTimeline",
    reason: "move-key",
    source: "keyboard",
    act: async (container) => {
      container.querySelector<HTMLElement>(".culmen-scheduler__event")!.focus();
      await userEvent.keyboard(" {ArrowDown} ");
    },
    shown: (container) =>
      container.querySelector(".culmen-scheduler__event")!.getAttribute("aria-label"),
    ...view((change) => (
      <ResourceTimeline
        defaultDate="2027-03-22"
        now="2027-03-22T10:00"
        resources={[{ id: "ana", label: "Ana" }]}
        defaultEvents={[
          { id: "call", title: "Call", start: "2027-03-22T09:00", end: "2027-03-22T10:00" },
        ]}
        onEventsChange={change}
      />
    )),
  },
  {
    name: "RunTimeline",
    reason: "item-press",
    source: "mouse",
    act: (container) => userEvent.click(timelineRow(container)),
    press: timelineRow,
    shown: (container) => container.querySelector("[role=row]")!.getAttribute("aria-selected"),
    ...view((change) => runTimeline({ onValueChange: change })),
  },
  {
    name: "RunTimeline branch",
    reason: "list-navigation",
    source: "keyboard",
    act: async (container) => {
      container.querySelector<HTMLElement>("[role=row]")!.focus();
      await userEvent.keyboard("{ArrowLeft}");
    },
    shown: (container) => container.querySelector("[role=row]")!.getAttribute("aria-expanded"),
    ...view((change) => runTimeline({ onExpandedChange: change })),
  },
  {
    name: "RunTimeline moment",
    ...stepped,
    ...view((change) => runTimeline({ onTimeChange: change })),
  },
  {
    name: "OrgChart",
    reason: "item-press",
    source: "mouse",
    act: (container) => userEvent.click(orgCard(container)),
    press: orgCard,
    shown: (container) => container.querySelector("[role=treeitem]")!.getAttribute("aria-selected"),
    ...view((change) => orgChart({ onValueChange: change })),
  },
  {
    name: "OrgChart reports",
    reason: "trigger-press",
    source: "mouse",
    act: (container) =>
      userEvent.click(container.querySelector<HTMLElement>(".culmen-org-chart__toggle")!),
    shown: (container) => container.querySelector("[role=treeitem]")!.getAttribute("aria-expanded"),
    ...view((change) => orgChart({ onExpandedChange: change })),
  },
  {
    name: "RunTree",
    reason: "item-press",
    source: "mouse",
    act: (container) => userEvent.click(runRow(container)),
    press: runRow,
    shown: (container) => container.querySelector("[role=treeitem]")!.getAttribute("aria-selected"),
    ...view((change) => runTree({ onValueChange: change })),
  },
  {
    name: "RunTree branch",
    reason: "list-navigation",
    source: "keyboard",
    act: async (container) => {
      container.querySelector<HTMLElement>("[role=treeitem]")!.focus();
      await userEvent.keyboard("{ArrowLeft}");
    },
    shown: (container) => container.querySelector("[role=treeitem]")!.getAttribute("aria-expanded"),
    ...view((change) => runTree({ onExpandedChange: change })),
  },
  {
    name: "Rating",
    ...pressed,
    reason: "item-press",
    act: pickLastRadio,
    ...view((change) => <Rating label="Score" defaultValue={2} onValueChange={change} />),
  },
  {
    ...triggered,
    name: "Reactions",
    reason: "item-press",
    act: (container) => userEvent.click(reactionIn(container)),
    press: reactionIn,
    shown: (container) => reactionIn(container).getAttribute("aria-pressed"),
    ...view((change) => (
      <Controlled start={false} onChange={change}>
        {(mine, setMine) => (
          <Reactions
            reactions={[{ emoji: "👍", by: ["Ada"], mine }]}
            onReact={({ reacted }, details) => setMine(reacted, details)}
          />
        )}
      </Controlled>
    )),
  },
  {
    ...triggered,
    name: "MessageVersions",
    reason: "next-press",
    shown: text,
    ...view((change) => <MessageVersions total={5} onValueChange={change} />),
  },
  {
    ...triggered,
    name: "Toggle",
    reason: "press",
    shown: lastPressed,
    ...view((change) => <Toggle onPressedChange={change}>Bold</Toggle>),
  },
  {
    ...triggered,
    name: "ToggleGroup",
    reason: "item-press",
    shown: lastPressed,
    ...view((change) => (
      <ToggleGroup aria-label="Format" onValueChange={change}>
        <Toggle value="bold">Bold</Toggle>
      </ToggleGroup>
    )),
  },
]);

describeTextRefusal(
  "TextField",
  view((change) => <TextField label="Code" onValueChange={change} defaultValue="1234" />).render,
);

describeTextRefusal(
  "PromptInput",
  view((change) => <PromptInput aria-label="Prompt" defaultValue="1234" onValueChange={change} />)
    .render,
);

describeTextRefusal(
  "Controlled TextField",
  view((change) => (
    <Controlled start="1234" onChange={change}>
      {(code, setCode) => <TextField label="Code" value={code} onValueChange={setCode} />}
    </Controlled>
  )).render,
);

test("a refusal after a form reset keeps what the reset chose", async () => {
  let refuse = false;
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = mount(
    <TextField
      label="Name"
      defaultValue="Ada"
      onValueChange={(_value, details) => refuse && details.cancel()}
    />,
    form,
  );
  const input = form.querySelector("input")!;
  await userEvent.type(input, "m");
  form.reset();
  refuse = true;
  await userEvent.type(input, "x");
  expect(input.value).toBe("Ada");
  dispose();
  form.remove();
});

test("gives an app its own ref and events on the input", async () => {
  const container = document.body.appendChild(document.createElement("main"));
  const ref = { current: null as HTMLInputElement | null };
  const onChange = vi.fn();
  const onInput = vi.fn();
  const dispose = mount(
    <TextField label="Name" ref={ref} onChange={onChange} onInput={onInput} />,
    container,
  );
  const input = container.querySelector("input")!;
  expect(ref.current).toBe(input);
  await userEvent.type(input, "A");
  expect(onChange).toHaveBeenCalledOnce();
  expect(onInput).toHaveBeenCalledOnce();
  dispose();
  expect(ref.current).toBeNull();
  container.remove();
});

test.each([
  ["uncontrolled", { defaultValue: "Ada" }],
  ["controlled", { value: "Ada" }],
])("a refused change that a script makes to a %s TextField is undone", async (_name, given) => {
  const container = document.body.appendChild(document.createElement("main"));
  const dispose = mount(
    <TextField label="Name" {...given} onValueChange={(_value, details) => details.cancel()} />,
    container,
  );
  const input = container.querySelector("input")!;
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  set.call(input, "Grace");
  input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  await expect.poll(() => input.value).toBe("Ada");
  dispose();
  container.remove();
});

test("an agent's choice in a Select says which agent made it", async () => {
  const container = document.body.appendChild(document.createElement("main"));
  const seen: ChangeDetails[] = [];
  const dispose = mount(
    <Select label="Role" items={items} onValueChange={(_value, details) => seen.push(details)} />,
    container,
  );
  await userEvent.click(container.querySelector('[role="combobox"]')!);
  const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].at(-1)!;
  changeAs({ source: "agent", agentId: "a1" }, () => flushSync(() => option.click()));
  await expect.poll(() => seen.length).toBe(1);
  expect(seen[0]).toMatchObject({ source: "agent", agentId: "a1" });
  dispose();
  container.remove();
});

test("an agent's choice in a Listbox says which agent made it", () => {
  const container = document.body.appendChild(document.createElement("main"));
  const seen = vi.fn();
  const dispose = mount(
    <Listbox label="Role" items={items} onValueChange={(_, details) => seen(details)} />,
    container,
  );
  const option = container.querySelector<HTMLElement>('[role="option"]')!;
  changeAs({ source: "agent", agentId: "a1" }, () => flushSync(() => option.click()));
  expect(seen).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ source: "agent", agentId: "a1" }),
  );
  dispose();
  container.remove();
});

test("calls the app's own onChange on a Checkbox", async () => {
  const container = document.body.appendChild(document.createElement("main"));
  const onChange = vi.fn();
  const dispose = mount(<Checkbox onChange={onChange}>Agree</Checkbox>, container);
  await userEvent.click(container.querySelector("input")!);
  expect(onChange).toHaveBeenCalledOnce();
  dispose();
  container.remove();
});

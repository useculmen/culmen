import "@culmen/css/change-history.css";
import "@culmen/css/text-field.css";
import "@culmen/css/native-select.css";
import "@culmen/css/button.css";
import "@culmen/css/stack.css";
import {
  ada,
  earlierHistory,
  longHistory,
  orderFields,
  pressRestore,
  recordHistory,
} from "@culmen/conformance/samples/history";
import {
  restorePreview,
  type HistoryChange,
  type HistoryEntry,
} from "@culmen/core/engines/history";
import spec from "@culmen/core/specs/change-history";
import { createSignal, onSettled, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Stack } from "../stack/stack.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { ChangeHistory, type ChangeHistoryProps } from "./change-history.tsx";

const width = { "inline-size": "min(34rem, 100vw - 2rem)" };

const meta = {
  title: "Components/Data display/ChangeHistory",
  component: ChangeHistory,
  parameters: { spec, screenshot: { width: 640, height: 900 } },
  args: {
    label: "Order history",
    entries: recordHistory,
    fields: orderFields,
  },
  render: (args) => (
    <div style={width}>
      <ChangeHistory {...args} />
    </div>
  ),
} satisfies Meta<typeof ChangeHistory>;

export default meta;

type Story = StoryObj<typeof meta>;

const nextEntry = (
  entries: readonly HistoryEntry[],
  changes: readonly HistoryChange[],
): HistoryEntry => ({
  id: `now-${entries.length}`,
  time: `2026-03-12T12:${String(entries.length).padStart(2, "0")}Z`,
  by: ada,
  changes,
});

export const RecordHistory: Story = {};

export const ByMonth: Story = { args: { groupBy: "month" } };

export const LongText: Story = {
  args: { label: "Contract history", entries: longHistory, defaultExpanded: ["terms"] },
};

function Pressed(props: { isConfirmed?: boolean; children: JSX.Element }) {
  let root!: HTMLDivElement;
  onSettled(() => void pressRestore(root, props.isConfirmed ?? false));
  return (
    <div style={width} ref={root}>
      {props.children}
    </div>
  );
}

function Restorable(props: ChangeHistoryProps) {
  const [entries, setEntries] = createSignal(untrack(() => props.entries));
  const restore = async (id: string) => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    setEntries((all) => {
      const { back } = restorePreview(all, id, orderFields);
      return [{ ...nextEntry(all, back), restoredFrom: id }, ...all];
    });
  };
  return (
    <Pressed>
      <ChangeHistory {...props} entries={entries()} onRestore={restore} />
    </Pressed>
  );
}

export const WithRestore: Story = {
  render: (args) => <Restorable {...args} />,
  parameters: { ready: 'body:has([role="alertdialog"]) .culmen-change-history__restore' },
};

export const RestoreRefused: Story = {
  args: { onRestore: async () => ({ error: "The parcel has left, so its status stays Shipped." }) },
  render: (args) => (
    <Pressed isConfirmed>
      <ChangeHistory {...args} />
    </Pressed>
  ),
  parameters: { ready: ".culmen-change-history__note[data-problem]" },
};

function Earlier(props: ChangeHistoryProps) {
  const [isLoading, setLoading] = createSignal(false);
  const [earlier, setEarlier] = createSignal<readonly HistoryEntry[]>([]);
  return (
    <div style={width}>
      <ChangeHistory
        {...props}
        entries={[...props.entries, ...earlier()]}
        status={isLoading() ? "running" : "done"}
        hasMore={earlier().length === 0}
        onLoadMore={() => {
          setLoading(true);
          setTimeout(() => {
            setEarlier(earlierHistory);
            setLoading(false);
          }, 600);
        }}
      />
    </div>
  );
}

export const LoadEarlier: Story = { render: (args) => <Earlier {...args} /> };

function Editable(props: ChangeHistoryProps) {
  const [entries, setEntries] = createSignal(untrack(() => props.entries));
  const [values, setValues] = createSignal<Readonly<Record<string, unknown>>>({
    status: "Shipped",
    packer: "Omar Haddad",
  });
  const write = (changes: readonly HistoryChange[], more: Partial<HistoryEntry> = {}) => {
    const changed = changes.filter(({ before, after }) => before !== after);
    if (changed.length === 0) return;
    setValues((all) => ({
      ...all,
      ...Object.fromEntries(changed.map(({ field, after }) => [field, after])),
    }));
    setEntries((all) => [{ ...nextEntry(all, changed), ...more }, ...all]);
  };
  const edit = (field: string, after: unknown) =>
    write([{ field, before: values()[field], after }]);
  return (
    <Stack gap="6" style={width}>
      <NativeSelect
        label="Status"
        items={["To pack", "Packed", "Shipped", "Delivered", "Cancelled"]}
        value={String(values()["status"])}
        onValueChange={(status) => edit("status", status)}
      />
      <TextField
        label="Packer"
        value={String(values()["packer"] ?? "")}
        onChange={(event) => edit("packer", event.currentTarget.value)}
      />
      <ChangeHistory
        {...props}
        entries={entries()}
        onRestore={(id) =>
          write(restorePreview(entries(), id, orderFields).back, { restoredFrom: id })
        }
      />
    </Stack>
  );
}

export const WithFields: Story = {
  args: { entries: recordHistory.slice(0, 2) },
  render: (args) => <Editable {...args} />,
};

export const NothingYet: Story = { args: { entries: [] } };

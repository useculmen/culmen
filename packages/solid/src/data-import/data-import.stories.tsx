import "@culmen/css/change-review.css";
import "@culmen/css/data-import.css";
import "@culmen/css/dialog.css";
import {
  customerFields,
  importSamples,
  matchAsAgent,
  mixedCustomers,
  sampleFile,
  unmatchedCustomers,
  walkImport,
  type ImportSample,
} from "@culmen/conformance/samples/import";
import {
  customerSheets,
  spreadsheetFile,
  unsureCustomers,
  type SpreadsheetSample,
} from "@culmen/conformance/samples/spreadsheet";
import { createOperator, type Operator } from "@culmen/core/engines/bridge";
import type { ImportAnswer, ImportContext } from "@culmen/core/engines/import";
import spec from "@culmen/core/specs/data-import";
import { createSignal, onSettled, Show } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ChangeReview } from "../change-review/change-review.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { DataImport, type DataImportProps } from "./data-import.tsx";

type CustomerImport = DataImportProps<typeof customerFields>;

const width = { "inline-size": "min(52rem, 100vw - 2rem)" };

const fileOf = (sample: Pick<ImportSample, "name" | "content"> | SpreadsheetSample) =>
  "sheets" in sample ? spreadsheetFile(sample) : sampleFile(sample);

const save = () => new Promise<void>((resolve) => setTimeout(resolve, 300));

const never = (_rows: readonly unknown[], { signal }: ImportContext) =>
  new Promise<void>((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  });

const refuseOne = (): ImportAnswer => ({
  refused: [{ row: 1, message: "This customer is blocked." }],
  updated: 1,
});

function Import(
  props: Partial<CustomerImport> & {
    sample?: Pick<ImportSample, "name" | "content"> | SpreadsheetSample;
    presses?: readonly ("next" | "start")[];
  },
) {
  let root!: HTMLDivElement;
  onSettled(() => {
    if (props.sample) void walkImport(root, fileOf(props.sample), props.presses);
  });
  return (
    <div style={width} ref={root}>
      <DataImport
        label="Import customers"
        fields={customerFields}
        onImport={props.onImport ?? save}
        operator={props.operator}
        actionNoun="Customers"
      />
    </div>
  );
}

const meta = {
  title: "Components/Forms/DataImport",
  component: DataImport,
  parameters: { spec, screenshot: { width: 900, height: 900 } },
} satisfies Meta<typeof DataImport>;

export default meta;

type Story = StoryObj<typeof DataImport>;

const given = { label: "Import customers", fields: customerFields, onImport: save };

export const ChooseFile: Story = {
  args: given,
  render: (args) => (
    <div style={width}>
      <DataImport {...args} />
    </div>
  ),
};

export const Matching: Story = {
  render: () => <Import sample={importSamples.unclear} />,
  parameters: { ready: '[data-step="match"]', phoneHeight: 1140 },
};

export const ChooseSheet: Story = {
  render: () => <Import sample={customerSheets} />,
  parameters: { ready: '[data-step="match"]', phoneHeight: 1210 },
};

export const MissingRequired: Story = {
  render: () => <Import sample={unmatchedCustomers} presses={["next"]} />,
  parameters: { ready: ".culmen-data-import__missing" },
};

export const FixProblems: Story = {
  render: () => <Import sample={mixedCustomers} presses={["next"]} />,
  parameters: {
    ready: ".culmen-data-import__wrong",
    screenshot: { width: 900, height: 1200 },
    phoneHeight: 1500,
  },
};

export const FixSpreadsheet: Story = {
  render: () => <Import sample={unsureCustomers} presses={["next"]} />,
  parameters: {
    ready: ".culmen-data-import__wrong",
    screenshot: { width: 900, height: 1200 },
    phoneHeight: 1500,
  },
};

export const AllReady: Story = {
  render: () => <Import sample={importSamples.clean} presses={["next"]} />,
  parameters: { ready: '.culmen-data-grid [role="gridcell"]' },
};

export const Importing: Story = {
  render: () => (
    <Import sample={importSamples.clean} presses={["next", "start"]} onImport={never} />
  ),
  parameters: { ready: '[data-step="result"]' },
};

export const Result: Story = {
  render: () => (
    <Import sample={importSamples.clean} presses={["next", "start"]} onImport={refuseOne} />
  ),
  parameters: { ready: ".culmen-data-import__refused" },
};

export const GivenTable: Story = {
  render: (args) => (
    <div style={width}>
      <DataImport {...args} />
    </div>
  ),
  args: {
    ...given,
    table: {
      header: ["Company", "Email", "Country"],
      rows: [
        ["Okafor Foods", "ada@okafor.example", "Nigeria"],
        ["Lin Studio", "grace@lin.example", "India"],
      ],
    },
  },
};

export const ReadFailed: Story = {
  render: () => <Import sample={importSamples.openQuote} />,
  parameters: { ready: ".culmen-data-import__missing" },
};

function ForAgents() {
  const [operator, setOperator] = createSignal<Operator>();
  let root!: HTMLDivElement;
  onSettled(() => {
    const made = createOperator({ allow: ({ confirm }) => confirm === undefined });
    setOperator(() => made);
    void matchAsAgent(root, made);
    return made.destroy;
  });
  return (
    <div style={{ display: "grid", gap: "1rem" }} ref={root}>
      <Show when={operator()}>{(made) => <ChangeReview staged={made().changes} />}</Show>
      <Import sample={unmatchedCustomers} operator={operator()} />
    </div>
  );
}

export const AgentSuggests: Story = {
  render: () => <ForAgents />,
  parameters: { ready: ".culmen-change-review__change, .culmen-change-review" },
};

export const InDialog: Story = {
  render: () => (
    <div style={{ ...width, "min-block-size": "52rem" }}>
      <Dialog.Root defaultOpen>
        <Dialog.Trigger>Import customers</Dialog.Trigger>
        <Dialog.Content size="lg">
          <Dialog.Title>Import customers</Dialog.Title>
          <DataImport
            label="Import customers"
            fields={customerFields}
            onImport={save}
            headingLevel={3}
          />
        </Dialog.Content>
      </Dialog.Root>
    </div>
  ),
};

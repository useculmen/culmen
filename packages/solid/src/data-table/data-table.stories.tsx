import "@culmen/css/badge.css";
import "@culmen/css/table.css";
import "@culmen/css/skeleton.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/pagination.css";
import "@culmen/css/native-select.css";
import "@culmen/css/data-table.css";
import "@culmen/css/filter-bar.css";
import spec from "@culmen/core/specs/data-table";
import type { GridFilter } from "@culmen/core/filter";
import { createMemo, createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Badge, type BadgeVariant } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { FilterBar } from "../filter-bar/filter-bar.tsx";
import { DataTable, type DataTableProps } from "./data-table.tsx";

interface Payment {
  id: string;
  email: string;
  status: string;
  amount: number;
}

const payments: Payment[] = [
  { id: "m5gr84i9", email: "ken@acme.io", status: "Success", amount: 316 },
  { id: "3u1reuv4", email: "abe@acme.io", status: "Success", amount: 242 },
  { id: "derv1ws0", email: "mona@acme.io", status: "Processing", amount: 837 },
  { id: "5kma53ae", email: "silas@acme.io", status: "Success", amount: 874 },
  { id: "bhqecj4p", email: "carla@acme.io", status: "Failed", amount: 721 },
  { id: "p0r8sd2x", email: "lena@acme.io", status: "Pending", amount: 129 },
  { id: "q8w7e6r5", email: "omar@acme.io", status: "Success", amount: 455 },
];

const statuses: Record<string, BadgeVariant> = {
  Success: "success",
  Processing: "accent",
  Pending: "warning",
  Failed: "danger",
};

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const meta = {
  title: "Components/Data display/DataTable",
  component: DataTable<Payment>,
  parameters: { spec },
  args: {
    caption: "Recent payments",
    data: payments,
    getRowId: (payment: Payment) => payment.id,
    defaultPageSize: 5,
    columns: [
      { key: "email", header: "Email", sortable: true },
      {
        key: "status",
        header: "Status",
        cell: (payment: Payment) => (
          <Badge variant={statuses[payment.status]!}>{payment.status}</Badge>
        ),
      },
      {
        key: "amount",
        header: "Amount",
        sortable: true,
        align: "end",
        cell: (payment: Payment) => money.format(payment.amount),
      },
    ],
  },
  render: (args) => (
    <div style={{ "inline-size": "24rem" }}>
      <DataTable {...args} />
    </div>
  ),
} satisfies Meta<typeof DataTable<Payment>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SortableColumns: Story = {};

export const SortedByAmount: Story = {
  args: { defaultSort: { key: "amount", direction: "descending" } },
};

export const SelectableRows: Story = { args: { selectable: true } };

export const CompactDensity: Story = { args: { density: "compact" } };

export const RowsPerPage: Story = { args: { selectable: true, pageSizes: [5, 10, 20] } };

export const NoResults: Story = { args: { data: [] } };

export const ExpandableRows: Story = {
  args: {
    selectable: true,
    defaultExpanded: ["3u1reuv4"],
    rowDetail: (payment: Payment) => `Payment ${payment.id} from ${payment.email}`,
    rowExpandable: (payment: Payment) => payment.status !== "Processing",
  },
};

export const LoadingFirstRows: Story = { args: { data: [], loading: true, selectable: true } };

export const LoadingMoreRows: Story = { args: { loading: true } };

export const TotalsRow: Story = {
  args: {
    selectable: true,
    columns: [
      { key: "email", header: "Email", sortable: true },
      { key: "status", header: "Status" },
      {
        key: "amount",
        header: "Amount",
        align: "end",
        cell: (payment: Payment) => money.format(payment.amount),
        total: (rows: readonly Payment[]) =>
          money.format(rows.reduce((sum, payment) => sum + payment.amount, 0)),
      },
    ],
  },
};

export const GroupedRows: Story = { args: { groupBy: "status", defaultHiddenColumns: ["status"] } };

interface Service {
  id: string;
  name: string;
  requests: number;
  errors: number;
  parts?: Service[];
}

const services: Service[] = [
  {
    id: "checkout",
    name: "Checkout",
    requests: 48200,
    errors: 1.8,
    parts: [
      {
        id: "payments",
        name: "Payments",
        requests: 21400,
        errors: 3.9,
        parts: [
          { id: "cards", name: "Cards", requests: 17900, errors: 4.6 },
          { id: "wallets", name: "Wallets", requests: 3500, errors: 0.2 },
        ],
      },
      { id: "cart", name: "Cart", requests: 26800, errors: 0.1 },
    ],
  },
  {
    id: "catalog",
    name: "Catalog",
    requests: 91300,
    errors: 0.1,
    parts: [{ id: "search", name: "Search", requests: 40100, errors: 0.2 }],
  },
  { id: "accounts", name: "Accounts", requests: 12700, errors: 0 },
];

const whole = new Intl.NumberFormat("en-US");

export const NestedRows: Story = {
  render: () => (
    <div style={{ "inline-size": "28rem" }}>
      <DataTable
        caption="Requests in the last hour"
        data={services}
        getRowId={(service) => service.id}
        getSubRows={(service) => service.parts}
        defaultExpanded={["checkout", "payments"]}
        defaultSelection={["cards"]}
        selectable
        columns={[
          { key: "name", header: "Service", sortable: true },
          {
            key: "requests",
            header: "Requests",
            sortable: true,
            align: "end",
            cell: ({ requests }) => whole.format(requests),
            total: (rows) => whole.format(rows.reduce((sum, { requests }) => sum + requests, 0)),
          },
          {
            key: "errors",
            header: "Errors",
            sortable: true,
            align: "end",
            cell: ({ errors }) => `${errors}%`,
          },
        ]}
      />
    </div>
  ),
};

export const ColumnChoice: Story = {
  args: { columnChoice: true, defaultHiddenColumns: ["status"] },
};

export const ColumnMoveAndResize: Story = {
  parameters: { screenshot: { width: 640, height: 480 } },
  args: {
    columnMove: true,
    columnResize: true,
    selectable: true,
    defaultColumnWidths: { status: 9 },
    columns: [
      { key: "email", header: "Email", sortable: true, minWidth: 10 },
      {
        key: "status",
        header: "Status",
        cell: (payment: Payment) => (
          <Badge variant={statuses[payment.status]!}>{payment.status}</Badge>
        ),
      },
      { key: "id", header: "Reference", nowrap: true, width: 8 },
      {
        key: "amount",
        header: "Amount",
        sortable: true,
        align: "end",
        width: 8,
        cell: (payment: Payment) => money.format(payment.amount),
        total: (rows: readonly Payment[]) =>
          money.format(rows.reduce((sum, payment) => sum + payment.amount, 0)),
      },
    ],
  },
  render: (args) => (
    <div style={{ "inline-size": "38rem", "max-inline-size": "100%" }}>
      <DataTable {...args} />
    </div>
  ),
};

interface Order {
  id: string;
  customer: string;
  placed: string;
  total: number;
}

const orders: Order[] = [
  { id: "A-1042", customer: "Northwind Books", placed: "2026-03-01", total: 316 },
  { id: "A-1043", customer: "Harbor Coffee", placed: "2026-03-02", total: 242.5 },
  { id: "A-1044", customer: "Juniper Studio", placed: "2026-03-02", total: 837 },
  { id: "A-1045", customer: "Alder & Finch", placed: "2026-03-04", total: 874 },
  { id: "A-1046", customer: "Meridian Labs", placed: "2026-03-05", total: 721.25 },
  { id: "A-1047", customer: "Copper Lane", placed: "2026-03-08", total: 129 },
];

const orderFields = [{ key: "total", label: "Total", type: "number" as const }];

function Orders() {
  const [filters, setFilters] = createSignal<readonly GridFilter[]>([]);
  return (
    <div style={{ "inline-size": "38rem", "max-inline-size": "100%" }}>
      <DataTable
        caption="Orders in March"
        data={orders}
        getRowId={(order) => order.id}
        defaultPageSize={5}
        exportFormats={["csv", "xlsx"]}
        columnChoice
        selectable
        defaultSelection={["A-1043", "A-1044"]}
        filters={filters()}
        toolbar={
          <FilterBar fields={orderFields} filters={filters()} onFiltersChange={setFilters} />
        }
        columns={[
          { key: "id", header: "Order", nowrap: true },
          { key: "customer", header: "Customer", sortable: true },
          { key: "placed", header: "Placed", type: "date", nowrap: true, sortable: true },
          {
            key: "total",
            header: "Total",
            sortable: true,
            align: "end",
            cell: ({ total }) => money.format(total),
          },
        ]}
      />
    </div>
  );
}

export const ExportRows: Story = {
  parameters: { screenshot: { width: 640, height: 480 } },
  render: () => <Orders />,
};

const exportRows = (ids: () => readonly string[]) => (
  <Button variant="outline" size="sm">
    Export {ids().length}
  </Button>
);

export const BulkActions: Story = {
  args: {
    selectable: true,
    defaultSelection: ["m5gr84i9", "derv1ws0"],
    bulkActions: exportRows,
  },
};

export const OffersAllRows: Story = {
  args: {
    selectable: true,
    selectAllRows: true,
    defaultSelection: ["m5gr84i9", "3u1reuv4", "derv1ws0", "5kma53ae", "bhqecj4p"],
  },
};

export const AllRowsSelectedOnServer: Story = {
  args: {
    manual: true,
    rowCount: 240,
    selectable: true,
    selectAllRows: true,
    defaultAllRowsSelected: true,
    data: payments.slice(0, 5),
    bulkActions: (_, allRows) => (
      <Button variant="outline" size="sm">
        {allRows() ? "Export everything" : "Export"}
      </Button>
    ),
  },
};

const statusFilter: GridFilter = { key: "status", operator: "is", values: ["Success"] };

function Filtered(props: DataTableProps<Payment>) {
  const [filters, setFilters] = createSignal<readonly GridFilter[]>([statusFilter]);
  const fields = createMemo(() => [
    { key: "status", label: "Status", options: Object.keys(statuses) },
    { key: "amount", label: "Amount", type: "number" as const },
  ]);
  return (
    <DataTable
      {...props}
      filters={filters()}
      toolbar={<FilterBar fields={fields()} filters={filters()} onFiltersChange={setFilters} />}
    />
  );
}

export const FilteredRows: Story = {
  parameters: { screenshot: { width: 640, height: 480 } },
  render: (args) => (
    <div style={{ "inline-size": "32rem" }}>
      <Filtered {...args} />
    </div>
  ),
};

interface Member {
  id: string;
  name: string;
  email: string;
  team: string;
  joined: string;
  status: string;
  seat: number;
}

const members: Member[] = [
  {
    id: "ada",
    name: "Ada Lovelace",
    email: "ada@northwind.example",
    team: "Research",
    joined: "2026-03-01",
    status: "Active",
    seat: 24,
  },
  {
    id: "grace",
    name: "Grace Hopper",
    email: "grace@northwind.example",
    team: "Platform",
    joined: "2026-01-14",
    status: "Active",
    seat: 24,
  },
  {
    id: "katherine",
    name: "Katherine Johnson",
    email: "katherine.johnson@northwind.example",
    team: "Flight planning",
    joined: "2026-04-22",
    status: "Invited",
    seat: 0,
  },
  {
    id: "alan",
    name: "Alan Turing",
    email: "alan@northwind.example",
    team: "Research",
    joined: "2026-02-09",
    status: "Suspended",
    seat: 12,
  },
];

const memberStatuses: Record<string, BadgeVariant> = {
  Active: "success",
  Invited: "accent",
  Suspended: "warning",
};

export const FoldsOnPhones: Story = {
  parameters: { screenshot: { width: 960, height: 480 }, phoneHeight: 896 },
  render: () => (
    <div style={{ "inline-size": "56rem", "max-inline-size": "100%" }}>
      <DataTable
        caption="Workspace members"
        data={members}
        getRowId={(member) => member.id}
        defaultSelection={["grace"]}
        selectable
        columnChoice
        columns={[
          { key: "name", header: "Name", sortable: true },
          { key: "email", header: "Email" },
          { key: "team", header: "Team", sortable: true },
          { key: "joined", header: "Joined", type: "date", nowrap: true, sortable: true },
          {
            key: "status",
            header: "Status",
            essential: true,
            cell: (member) => (
              <Badge variant={memberStatuses[member.status]!}>{member.status}</Badge>
            ),
          },
          {
            key: "seat",
            header: "Monthly cost",
            align: "end",
            cell: ({ seat }) => money.format(seat),
            total: (rows) => money.format(rows.reduce((sum, { seat }) => sum + seat, 0)),
          },
        ]}
      />
    </div>
  ),
};

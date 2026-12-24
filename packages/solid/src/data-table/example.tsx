import "@culmen/css/badge.css";
import "@culmen/css/data-table.css";
import { createSignal } from "solid-js";
import { Badge } from "../badge/badge.tsx";
import { DataTable } from "./data-table.tsx";

interface Payment {
  id: string;
  email: string;
  status: "Paid" | "Failed";
  amount: number;
}

const payments: Payment[] = [
  { id: "m5gr84i9", email: "ken@acme.io", status: "Paid", amount: 316 },
  { id: "3u1reuv4", email: "abe@acme.io", status: "Paid", amount: 242 },
  { id: "bhqecj4p", email: "carla@acme.io", status: "Failed", amount: 721 },
];

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function Example() {
  const [page, setPage] = createSignal(1);
  return (
    <DataTable
      caption="Recent payments"
      data={payments}
      getRowId={(payment) => payment.id}
      page={page()}
      onPageChange={setPage}
      defaultPageSize={10}
      empty="No payments found"
      columns={[
        { key: "email", header: "Email", sortable: true },
        {
          key: "status",
          header: "Status",
          cell: (payment) => (
            <Badge variant={payment.status === "Paid" ? "success" : "danger"}>
              {payment.status}
            </Badge>
          ),
        },
        {
          key: "amount",
          header: "Amount",
          align: "end",
          sortable: true,
          cell: (payment) => money.format(payment.amount),
        },
      ]}
    />
  );
}

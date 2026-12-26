import "@culmen/css/data-table.css";
import "@culmen/css/empty.css";
import "@culmen/css/record-list.css";
import { urlRecordView, type SavedRecordView } from "@culmen/core/engines/records";
import type { FilterField } from "@culmen/core/filter";
import { DataTable } from "../data-table/data-table.tsx";
import { Empty } from "../empty/empty.tsx";
import { createUrlState } from "../url-state/index.ts";
import { RecordList } from "./record-list.tsx";

const people = [
  { id: "1", name: "Ada Okafor", team: "Design", email: "ada@example.com" },
  { id: "2", name: "Omar Haddad", team: "Support", email: "omar@example.com" },
  { id: "3", name: "Grace Lin", team: "Design", email: "grace@example.com" },
];

const fields: FilterField[] = [{ key: "team", label: "Team", options: ["Design", "Support"] }];

const views: SavedRecordView[] = [
  { id: "everyone", label: "Everyone" },
  {
    id: "design",
    label: "Design",
    filters: [{ key: "team", operator: "is", values: ["Design"] }],
  },
];

const invite = (ids: readonly string[]) =>
  fetch("/invitations", { method: "POST", body: JSON.stringify(ids) }).then(async (answer) => {
    if (!answer.ok) throw new Error(await answer.text());
  });

export function Example() {
  const [view, setView] = createUrlState("people", urlRecordView(views));
  return (
    <RecordList
      label="People"
      rows={people}
      getRowId={({ id }) => id}
      columns={[
        { key: "name", header: "Name", sortable: true },
        { key: "team", header: "Team", sortable: true },
        { key: "email", header: "Email" },
      ]}
      views={views}
      view={view()}
      onViewChange={setView}
      fields={fields}
      searchKeys={["name", "email"]}
      actions={[{ id: "invite", label: "Invite", run: invite }]}
      empty={<Empty title="No people yet" />}
    >
      {(table) => <DataTable {...table} />}
    </RecordList>
  );
}

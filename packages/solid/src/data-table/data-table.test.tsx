import "@culmen/css/table.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/pagination.css";
import "@culmen/css/native-select.css";
import "@culmen/css/data-table.css";
import { dataTableFixture, describeDataTable } from "@culmen/conformance/data-table";
import { render } from "@solidjs/web";
import { flush, omit } from "solid-js";
import { DataTable } from "./data-table.tsx";

describeDataTable((props, container) => {
  const rest = omit(props, "people");
  const dispose = render(
    () => (
      <DataTable
        {...rest}
        caption={dataTableFixture.caption}
        data={props.people ?? dataTableFixture.people}
        columns={dataTableFixture.columns}
        getRowId={(person) => person.id}
        defaultPageSize={dataTableFixture.defaultPageSize}
      />
    ),
    container,
  );
  flush();
  return dispose;
});

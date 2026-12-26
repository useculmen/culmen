import "./data-table.css";
import "./record-list.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeRecordList } from "@culmen/conformance/record-list";
import spec from "@culmen/core/specs/record-list";

describeRecordList(
  ({ class: className }, container) => ({
    set: () => {},
    dispose: renderMarkup(spec)(className ? { class: className } : {}, container),
  }),
  { scripted: false },
);

import "./change-history.css";
import {
  describeChangeHistory,
  renderChangeHistoryMarkup,
} from "@culmen/conformance/change-history";

describeChangeHistory(renderChangeHistoryMarkup, { scripted: false });

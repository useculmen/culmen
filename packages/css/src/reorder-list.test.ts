import "./reorder-list.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeReorderList } from "@culmen/conformance/reorder-list";
import spec from "@culmen/core/specs/reorder-list";

describeReorderList(renderMarkup(spec), { scripted: false });

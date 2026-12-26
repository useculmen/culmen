import "./access-list.css";
import { describeAccessList } from "@culmen/conformance/access-list";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/access-list";

describeAccessList(renderMarkup(spec), { scripted: false });

import "./item.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeItem } from "@culmen/conformance/item";
import spec from "@culmen/core/specs/item";

describeItem(renderMarkup(spec));

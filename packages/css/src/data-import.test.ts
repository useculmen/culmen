import "./data-import.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeDataImport } from "@culmen/conformance/data-import";
import spec from "@culmen/core/specs/data-import";

describeDataImport(renderMarkup(spec));

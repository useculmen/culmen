import "./pagination.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describePagination } from "@culmen/conformance/pagination";
import spec from "@culmen/core/specs/pagination";

describePagination(renderMarkup(spec), { scripted: false });

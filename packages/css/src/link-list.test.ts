import "./link-list.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeLinkList } from "@culmen/conformance/link-list";
import spec from "@culmen/core/specs/link-list";

describeLinkList(renderMarkup(spec));

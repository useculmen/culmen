import "./description-list.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeDescriptionList } from "@culmen/conformance/description-list";
import spec from "@culmen/core/specs/description-list";

describeDescriptionList(renderMarkup(spec));

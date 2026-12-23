import "./message-versions.css";
import { describeMessageVersions } from "@culmen/conformance/message-versions";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/message-versions";

describeMessageVersions(renderMarkup(spec));

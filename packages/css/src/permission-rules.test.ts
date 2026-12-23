import "./permission-rules.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describePermissionRules } from "@culmen/conformance/permission-rules";
import spec from "@culmen/core/specs/permission-rules";

describePermissionRules(renderMarkup(spec), { scripted: false });

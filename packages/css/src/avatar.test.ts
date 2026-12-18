import "./avatar.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeAvatar } from "@culmen/conformance/avatar";
import spec from "@culmen/core/specs/avatar";

describeAvatar(renderMarkup(spec), { scripted: false });

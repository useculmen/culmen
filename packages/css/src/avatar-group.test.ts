import "./avatar-group.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeAvatarGroup } from "@culmen/conformance/avatar-group";
import spec from "@culmen/core/specs/avatar-group";

describeAvatarGroup(renderMarkup(spec), { scripted: false });

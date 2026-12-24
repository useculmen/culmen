import "./scope-switcher.css";
import "./sidebar.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeScopeSwitcher } from "@culmen/conformance/scope-switcher";
import spec from "@culmen/core/specs/scope-switcher";

describeScopeSwitcher(renderMarkup(spec), { scripted: false });

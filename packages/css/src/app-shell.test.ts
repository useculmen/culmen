import "./app-shell.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeAppShell } from "@culmen/conformance/app-shell";
import spec from "@culmen/core/specs/app-shell";

describeAppShell(renderMarkup(spec), { scripted: false });

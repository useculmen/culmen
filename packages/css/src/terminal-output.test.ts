import "./terminal-output.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeTerminalOutput } from "@culmen/conformance/terminal-output";
import spec from "@culmen/core/specs/terminal-output";

describeTerminalOutput(renderMarkup(spec));

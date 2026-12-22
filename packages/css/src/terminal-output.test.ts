import "./terminal-output.css";
import {
  describeTerminalOutput,
  renderTerminalOutputMarkup,
} from "@culmen/conformance/terminal-output";

describeTerminalOutput(renderTerminalOutputMarkup, { scripted: false });

import "./board.css";
import "./button.css";
import "./icon-button.css";
import "./icon.css";
import { describeBoard } from "@culmen/conformance/board";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/board";

describeBoard(renderMarkup(spec), { scripted: false });

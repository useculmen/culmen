import "./undo-deadline.css";
import { describeUndoDeadline, renderUndoMarkup } from "@culmen/conformance/undo-deadline";

describeUndoDeadline(renderUndoMarkup, { scripted: false });

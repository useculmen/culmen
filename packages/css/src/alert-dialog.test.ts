import "./button.css";
import "./alert-dialog.css";
import { describeAlertDialog, renderAlertDialogMarkup } from "@culmen/conformance/alert-dialog";

describeAlertDialog(renderAlertDialogMarkup, { scripted: false });

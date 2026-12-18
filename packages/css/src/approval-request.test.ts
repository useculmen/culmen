import "./approval-request.css";
import { describeApprovalRequest } from "@culmen/conformance/approval-request";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/approval-request";

describeApprovalRequest(renderMarkup(spec), { scripted: false });

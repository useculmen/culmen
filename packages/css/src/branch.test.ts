import "./branch.css";
import { describeBranch } from "@culmen/conformance/branch";
import { renderMarkup } from "@culmen/conformance/markup";
import spec from "@culmen/core/specs/branch";

describeBranch(renderMarkup(spec));

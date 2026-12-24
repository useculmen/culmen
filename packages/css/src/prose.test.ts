import "./prose.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeProse } from "@culmen/conformance/prose";
import spec from "@culmen/core/specs/prose";

describeProse(renderMarkup(spec));

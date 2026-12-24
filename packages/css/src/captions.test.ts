import "./captions.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeCaptions } from "@culmen/conformance/captions";
import spec from "@culmen/core/specs/captions";

describeCaptions(renderMarkup(spec));

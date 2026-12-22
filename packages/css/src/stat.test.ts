import "./stat.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeStat } from "@culmen/conformance/stat";
import spec from "@culmen/core/specs/stat";

describeStat(renderMarkup(spec), { linked: false });

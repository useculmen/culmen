import "./rating.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeRating } from "@culmen/conformance/rating";
import spec from "@culmen/core/specs/rating";

describeRating(renderMarkup(spec), { scripted: false });

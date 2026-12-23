import "./reactions.css";
import { renderMarkup } from "@culmen/conformance/markup";
import { describeReactions } from "@culmen/conformance/reactions";
import spec from "@culmen/core/specs/reactions";

describeReactions(renderMarkup(spec));
